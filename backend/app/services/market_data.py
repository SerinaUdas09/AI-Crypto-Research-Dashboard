"""Market data service with multiple API providers and demo fallback."""
import asyncio
import json
import random
import time
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Any, Optional

import httpx
import pandas as pd
import numpy as np
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from app.models.market_data import Asset, OHLCVData, PriceTick


class MarketDataService:
    """Service for fetching and managing cryptocurrency market data."""

    # Supported assets with their identifiers across APIs
    SUPPORTED_ASSETS = [
        {"symbol": "BTC", "name": "Bitcoin", "coingecko_id": "bitcoin", "binance_symbol": "BTCUSDT"},
        {"symbol": "ETH", "name": "Ethereum", "coingecko_id": "ethereum", "binance_symbol": "ETHUSDT"},
        {"symbol": "SOL", "name": "Solana", "coingecko_id": "solana", "binance_symbol": "SOLUSDT"},
        {"symbol": "ADA", "name": "Cardano", "coingecko_id": "cardano", "binance_symbol": "ADAUSDT"},
        {"symbol": "DOT", "name": "Polkadot", "coingecko_id": "polkadot", "binance_symbol": "DOTUSDT"},
        {"symbol": "AVAX", "name": "Avalanche", "coingecko_id": "avalanche-2", "binance_symbol": "AVAXUSDT"},
        {"symbol": "MATIC", "name": "Polygon", "coingecko_id": "matic-network", "binance_symbol": "MATICUSDT"},
        {"symbol": "LINK", "name": "Chainlink", "coingecko_id": "chainlink", "binance_symbol": "LINKUSDT"},
        {"symbol": "UNI", "name": "Uniswap", "coingecko_id": "uniswap", "binance_symbol": "UNIUSDT"},
        {"symbol": "ATOM", "name": "Cosmos", "coingecko_id": "cosmos", "binance_symbol": "ATOMUSDT"},
    ]

    # Timeframe mappings
    TIMEFRAME_MAP = {
        "1m": "1m",
        "5m": "5m",
        "15m": "15m",
        "1h": "1h",
        "4h": "4h",
        "1d": "1d",
        "1w": "1w",
    }

    COINGECKO_TIMEFRAME_MAP = {
        "1m": "1",
        "5m": "5",
        "15m": "15",
        "1h": "60",
        "4h": "240",
        "1d": "1d",
        "1w": "1w",
    }

    BINANCE_TIMEFRAME_MAP = {
        "1m": "1m",
        "5m": "5m",
        "15m": "15m",
        "1h": "1h",
        "4h": "4h",
        "1d": "1d",
        "1w": "1w",
    }

    def __init__(self, db: Optional[Session] = None):
        self.db = db or SessionLocal()
        self._cache = {}
        self._cache_timestamps = {}
        self._client: Optional[httpx.AsyncClient] = None

    async def _get_client(self) -> httpx.AsyncClient:
        """Get or create HTTP client."""
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                timeout=30.0,
                limits=httpx.Limits(max_connections=10, max_keepalive_connections=5),
            )
        return self._client

    async def close(self):
        """Close HTTP client."""
        if self._client and not self._client.is_closed:
            await self._client.aclose()

    def _get_cache_key(self, prefix: str, *args) -> str:
        """Generate cache key."""
        return f"{prefix}:{':'.join(str(a) for a in args)}"

    def _is_cache_valid(self, key: str) -> bool:
        """Check if cache entry is still valid."""
        if key not in self._cache_timestamps:
            return False
        age = time.time() - self._cache_timestamps[key]
        return age < settings.cache_ttl_seconds

    def _set_cache(self, key: str, value: Any):
        """Set cache entry with timestamp."""
        self._cache[key] = value
        self._cache_timestamps[key] = time.time()
        # Simple cache size management
        if len(self._cache) > settings.cache_max_size:
            oldest_key = min(self._cache_timestamps, key=self._cache_timestamps.get)
            del self._cache[oldest_key]
            del self._cache_timestamps[oldest_key]

    def initialize_assets(self) -> list[Asset]:
        """Initialize supported assets in database."""
        assets = []
        for asset_data in self.SUPPORTED_ASSETS:
            asset = self.db.query(Asset).filter(Asset.symbol == asset_data["symbol"]).first()
            if not asset:
                asset = Asset(**asset_data)
                self.db.add(asset)
            assets.append(asset)
        self.db.commit()
        return assets

    async def fetch_current_prices(self, symbols: Optional[list[str]] = None) -> dict[str, dict]:
        """Fetch current prices for specified symbols."""
        cache_key = self._get_cache_key("prices", ",".join(sorted(symbols or [])))
        if self._is_cache_valid(cache_key):
            cached = self._cache[cache_key]
            cached["source"] = f"{cached.get('source', 'cache')} (cached)"
            return cached

        if symbols is None:
            symbols = [a["symbol"] for a in self.SUPPORTED_ASSETS]

        # Try CoinGecko first
        result = await self._fetch_from_coingecko(symbols)
        if result:
            self._set_cache(cache_key, result)
            return result

        # Try Binance as fallback
        result = await self._fetch_from_binance(symbols)
        if result:
            self._set_cache(cache_key, result)
            return result

        # Use demo data as last resort
        result = self._generate_demo_prices(symbols)
        result["source"] = "demo (simulated)"
        result["is_demo"] = True
        return result

    async def _fetch_from_coingecko(self, symbols: list[str]) -> Optional[dict]:
        """Fetch prices from CoinGecko API."""
        try:
            coingecko_ids = []
            symbol_to_id = {}
            for asset in self.SUPPORTED_ASSETS:
                if asset["symbol"] in symbols:
                    coingecko_ids.append(asset["coingecko_id"])
                    symbol_to_id[asset["coingecko_id"]] = asset["symbol"]

            if not coingecko_ids:
                return None

            client = await self._get_client()
            params = {
                "ids": ",".join(coingecko_ids),
                "vs_currencies": "usd",
                "include_24hr_vol": "true",
                "include_24hr_change": "true",
                "include_last_updated_at": "true",
            }
            headers = {}
            if settings.coingecko_api_key:
                headers["x-cg-demo-api-key"] = settings.coingecko_api_key

            response = await client.get(
                f"{settings.coingecko_api_url}/simple/price",
                params=params,
                headers=headers,
            )

            if response.status_code == 429:
                # Rate limited
                return None

            response.raise_for_status()
            data = response.json()

            result = {
                "source": "CoinGecko",
                "currency": "USD",
                "timestamp": datetime.utcnow().isoformat(),
                "is_demo": False,
                "data": {},
            }

            for coingecko_id, price_data in data.items():
                symbol = symbol_to_id.get(coingecko_id)
                if symbol:
                    result["data"][symbol] = {
                        "price": price_data.get("usd"),
                        "volume_24h": price_data.get("usd_24h_vol"),
                        "change_24h": price_data.get("usd_24h_change"),
                        "change_24h_pct": price_data.get("usd_24h_change"),
                        "last_updated": price_data.get("last_updated_at"),
                    }

            return result if result["data"] else None

        except Exception as e:
            print(f"CoinGecko API error: {e}")
            return None

    async def _fetch_from_binance(self, symbols: list[str]) -> Optional[dict]:
        """Fetch prices from Binance public API."""
        try:
            binance_symbols = []
            symbol_map = {}
            for asset in self.SUPPORTED_ASSETS:
                if asset["symbol"] in symbols and asset["binance_symbol"]:
                    binance_symbols.append(asset["binance_symbol"])
                    symbol_map[asset["binance_symbol"]] = asset["symbol"]

            if not binance_symbols:
                return None

            client = await self._get_client()
            # Use 24hr ticker for multiple symbols
            params = {"symbols": json.dumps(binance_symbols)}
            response = await client.get(
                f"{settings.binance_api_url}/api/v3/ticker/24hr",
                params=params,
            )

            response.raise_for_status()
            data = response.json()

            result = {
                "source": "Binance",
                "currency": "USDT",
                "timestamp": datetime.utcnow().isoformat(),
                "is_demo": False,
                "data": {},
            }

            for item in data:
                symbol = symbol_map.get(item["symbol"])
                if symbol:
                    price = float(item["lastPrice"])
                    change = float(item["priceChange"])
                    change_pct = float(item["priceChangePercent"])
                    volume = float(item["volume"]) * price  # Quote volume

                    result["data"][symbol] = {
                        "price": price,
                        "volume_24h": volume,
                        "change_24h": change,
                        "change_24h_pct": change_pct,
                        "high_24h": float(item["highPrice"]),
                        "low_24h": float(item["lowPrice"]),
                    }

            return result if result["data"] else None

        except Exception as e:
            print(f"Binance API error: {e}")
            return None

    def _generate_demo_prices(self, symbols: list[str]) -> dict:
        """Generate realistic demo price data."""
        base_prices = {
            "BTC": 67000, "ETH": 3400, "SOL": 170, "ADA": 0.45,
            "DOT": 7.2, "AVAX": 35, "MATIC": 0.85, "LINK": 14.5,
            "UNI": 10.2, "ATOM": 8.8,
        }

        result = {
            "source": "Demo Data (Simulated)",
            "currency": "USD",
            "timestamp": datetime.utcnow().isoformat(),
            "is_demo": True,
            "data": {},
        }

        for symbol in symbols:
            base = base_prices.get(symbol, 100)
            # Add some random walk
            change_pct = random.uniform(-5, 5)
            price = base * (1 + change_pct / 100)
            volume = random.uniform(1_000_000, 10_000_000_000)

            result["data"][symbol] = {
                "price": round(price, 2),
                "volume_24h": round(volume, 2),
                "change_24h": round(base * change_pct / 100, 2),
                "change_24h_pct": round(change_pct, 2),
                "high_24h": round(price * 1.03, 2),
                "low_24h": round(price * 0.97, 2),
            }

        return result

    async def fetch_ohlcv(
        self,
        symbol: str,
        timeframe: str,
        limit: int = 500,
        start_time: Optional[datetime] = None,
        end_time: Optional[datetime] = None,
    ) -> list[dict]:
        """Fetch OHLCV candlestick data."""
        cache_key = self._get_cache_key("ohlcv", symbol, timeframe, limit, start_time, end_time)
        if self._is_cache_valid(cache_key):
            cached = self._cache[cache_key]
            for c in cached:
                c["source"] = f"{c.get('source', 'cache')} (cached)"
            return cached

        # Try CoinGecko
        result = await self._fetch_ohlcv_coingecko(symbol, timeframe, limit)
        if result:
            self._set_cache(cache_key, result)
            return result

        # Try Binance
        result = await self._fetch_ohlcv_binance(symbol, timeframe, limit, start_time, end_time)
        if result:
            self._set_cache(cache_key, result)
            return result

        # Demo data
        result = self._generate_demo_ohlcv(symbol, timeframe, limit)
        for c in result:
            c["source"] = "demo (simulated)"
            c["is_demo"] = True
        return result

    async def _fetch_ohlcv_coingecko(
        self, symbol: str, timeframe: str, limit: int
    ) -> Optional[list[dict]]:
        """Fetch OHLCV from CoinGecko."""
        try:
            asset = next((a for a in self.SUPPORTED_ASSETS if a["symbol"] == symbol), None)
            if not asset:
                return None

            cg_timeframe = self.COINGECKO_TIMEFRAME_MAP.get(timeframe)
            if not cg_timeframe:
                return None

            # Calculate days based on timeframe and limit
            tf_minutes = {"1m": 1, "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440, "1w": 10080}
            days = max(1, (limit * tf_minutes.get(timeframe, 60)) / 1440)
            days = min(days, 365)  # CoinGecko free tier limit

            client = await self._get_client()
            params = {
                "vs_currency": "usd",
                "days": str(int(days)),
            }
            headers = {}
            if settings.coingecko_api_key:
                headers["x-cg-demo-api-key"] = settings.coingecko_api_key

            response = await client.get(
                f"{settings.coingecko_api_url}/coins/{asset['coingecko_id']}/ohlc",
                params=params,
                headers=headers,
            )

            if response.status_code == 429:
                return None

            response.raise_for_status()
            data = response.json()

            # CoinGecko returns [timestamp, open, high, low, close]
            result = []
            for candle in data[-limit:]:
                result.append({
                    "timestamp": datetime.fromtimestamp(candle[0] / 1000),
                    "open": candle[1],
                    "high": candle[2],
                    "low": candle[3],
                    "close": candle[4],
                    "volume": 0,  # CoinGecko OHLC doesn't include volume
                    "source": "CoinGecko",
                    "is_demo": False,
                })

            return result if result else None

        except Exception as e:
            print(f"CoinGecko OHLCV error: {e}")
            return None

    async def _fetch_ohlcv_binance(
        self,
        symbol: str,
        timeframe: str,
        limit: int,
        start_time: Optional[datetime],
        end_time: Optional[datetime],
    ) -> Optional[list[dict]]:
        """Fetch OHLCV from Binance."""
        try:
            asset = next((a for a in self.SUPPORTED_ASSETS if a["symbol"] == symbol), None)
            if not asset or not asset["binance_symbol"]:
                return None

            binance_tf = self.BINANCE_TIMEFRAME_MAP.get(timeframe)
            if not binance_tf:
                return None

            client = await self._get_client()
            params = {
                "symbol": asset["binance_symbol"],
                "interval": binance_tf,
                "limit": min(limit, 1000),
            }

            if start_time:
                params["startTime"] = int(start_time.timestamp() * 1000)
            if end_time:
                params["endTime"] = int(end_time.timestamp() * 1000)

            response = await client.get(
                f"{settings.binance_api_url}/api/v3/klines",
                params=params,
            )

            response.raise_for_status()
            data = response.json()

            result = []
            for candle in data:
                result.append({
                    "timestamp": datetime.fromtimestamp(candle[0] / 1000),
                    "open": float(candle[1]),
                    "high": float(candle[2]),
                    "low": float(candle[3]),
                    "close": float(candle[4]),
                    "volume": float(candle[5]),
                    "source": "Binance",
                    "is_demo": False,
                })

            return result if result else None

        except Exception as e:
            print(f"Binance OHLCV error: {e}")
            return None

    def _generate_demo_ohlcv(self, symbol: str, timeframe: str, limit: int) -> list[dict]:
        """Generate realistic demo OHLCV data using random walk."""
        base_prices = {
            "BTC": 67000, "ETH": 3400, "SOL": 170, "ADA": 0.45,
            "DOT": 7.2, "AVAX": 35, "MATIC": 0.85, "LINK": 14.5,
            "UNI": 10.2, "ATOM": 8.8,
        }

        tf_minutes = {"1m": 1, "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440, "1w": 10080}
        minutes = tf_minutes.get(timeframe, 60)

        base_price = base_prices.get(symbol, 100)
        volatility = 0.02  # 2% per period

        result = []
        current_time = datetime.utcnow() - timedelta(minutes=minutes * limit)
        price = base_price

        for i in range(limit):
            # Random walk with drift
            drift = random.uniform(-0.001, 0.001)
            shock = random.uniform(-volatility, volatility)
            change = drift + shock

            open_price = price
            close_price = price * (1 + change)
            high_price = max(open_price, close_price) * (1 + random.uniform(0, 0.005))
            low_price = min(open_price, close_price) * (1 - random.uniform(0, 0.005))
            volume = random.uniform(1000, 100000) * base_price

            result.append({
                "timestamp": current_time,
                "open": round(open_price, 8),
                "high": round(high_price, 8),
                "low": round(low_price, 8),
                "close": round(close_price, 8),
                "volume": round(volume, 2),
            })

            price = close_price
            current_time += timedelta(minutes=minutes)

        return result

    def store_ohlcv(self, symbol: str, timeframe: str, candles: list[dict]) -> int:
        """Store OHLCV data in database."""
        asset = self.db.query(Asset).filter(Asset.symbol == symbol).first()
        if not asset:
            return 0

        stored = 0
        for candle in candles:
            existing = self.db.query(OHLCVData).filter(
                OHLCVData.asset_id == asset.id,
                OHLCVData.timeframe == timeframe,
                OHLCVData.timestamp == candle["timestamp"],
            ).first()

            if not existing:
                ohlcv = OHLCVData(
                    asset_id=asset.id,
                    timeframe=timeframe,
                    timestamp=candle["timestamp"],
                    open=Decimal(str(candle["open"])),
                    high=Decimal(str(candle["high"])),
                    low=Decimal(str(candle["low"])),
                    close=Decimal(str(candle["close"])),
                    volume=Decimal(str(candle["volume"])),
                    source=candle.get("source", "unknown"),
                    is_demo=candle.get("is_demo", False),
                )
                self.db.add(ohlcv)
                stored += 1

        self.db.commit()
        return stored

    def store_price_tick(self, symbol: str, data: dict) -> PriceTick:
        """Store price tick in database."""
        asset = self.db.query(Asset).filter(Asset.symbol == symbol).first()
        if not asset:
            raise ValueError(f"Asset {symbol} not found")

        tick = PriceTick(
            asset_id=asset.id,
            price=Decimal(str(data["price"])),
            volume_24h=Decimal(str(data.get("volume_24h", 0))) if data.get("volume_24h") else None,
            change_24h=Decimal(str(data.get("change_24h", 0))) if data.get("change_24h") else None,
            change_24h_pct=Decimal(str(data.get("change_24h_pct", 0))) if data.get("change_24h_pct") else None,
            high_24h=Decimal(str(data.get("high_24h", 0))) if data.get("high_24h") else None,
            low_24h=Decimal(str(data.get("low_24h", 0))) if data.get("low_24h") else None,
            source=data.get("source", "unknown"),
            is_demo=data.get("is_demo", False),
        )
        self.db.add(tick)
        self.db.commit()
        return tick

    def get_stored_ohlcv(
        self, symbol: str, timeframe: str, limit: int = 500
    ) -> list[OHLCVData]:
        """Get stored OHLCV data from database."""
        asset = self.db.query(Asset).filter(Asset.symbol == symbol).first()
        if not asset:
            return []

        return (
            self.db.query(OHLCVData)
            .filter(
                OHLCVData.asset_id == asset.id,
                OHLCVData.timeframe == timeframe,
            )
            .order_by(OHLCVData.timestamp.desc())
            .limit(limit)
            .all()
        )

    def get_latest_price(self, symbol: str) -> Optional[PriceTick]:
        """Get latest stored price tick."""
        asset = self.db.query(Asset).filter(Asset.symbol == symbol).first()
        if not asset:
            return None

        return (
            self.db.query(PriceTick)
            .filter(PriceTick.asset_id == asset.id)
            .order_by(PriceTick.timestamp.desc())
            .first()
        )

    def get_all_assets(self) -> list[Asset]:
        """Get all supported assets."""
        return self.db.query(Asset).filter(Asset.is_active == True).all()

    async def refresh_all_data(self) -> dict:
        """Refresh prices and OHLCV for all assets."""
        results = {"prices": 0, "ohlcv": 0, "errors": []}

        # Fetch current prices
        try:
            prices = await self.fetch_current_prices()
            for symbol, data in prices.get("data", {}).items():
                self.store_price_tick(symbol, data)
                results["prices"] += 1
        except Exception as e:
            results["errors"].append(f"Prices: {e}")

        # Fetch OHLCV for each asset (1h timeframe, 500 candles)
        for asset in self.SUPPORTED_ASSETS:
            try:
                candles = await self.fetch_ohlcv(asset["symbol"], "1h", 500)
                self.store_ohlcv(asset["symbol"], "1h", candles)
                results["ohlcv"] += len(candles)
            except Exception as e:
                results["errors"].append(f"{asset['symbol']} OHLCV: {e}")

        return results