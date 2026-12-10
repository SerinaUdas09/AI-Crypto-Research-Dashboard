import { useEffect, useRef, useMemo } from 'react';
import { createChart, IChartApi, ISeriesApi, LineStyle, ColorType, UTCTimestamp } from 'lightweight-charts';
import { OHLCVData, IndicatorData } from '../../contexts/DataContext';

interface CandlestickChartProps {
  data: OHLCVData[];
  height?: number;
  indicators?: IndicatorData;
}

export function CandlestickChart({ data, height = 500, indicators }: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const indicatorSeriesRef = useRef<Map<string, ISeriesApi<'Line'>>>(new Map());

  // Format data for lightweight-charts
  const chartData = useMemo(() => {
    return data.map(d => {
      const ts = typeof d.timestamp === 'string' ? new Date(d.timestamp).getTime() : d.timestamp;
      return {
        time: Math.floor(ts / 1000) as UTCTimestamp,
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
      };
    }).sort((a, b) => a.time - b.time);
  }, [data]);

  // Check if chart can render
  const canRender = useMemo(() => data && data.length > 0, [data]);

  // Initialize chart
  useEffect(() => {
    if (!canRender) return;

    const container = containerRef.current;
    if (!container) return;

    // Force layout if needed
    container.style.width = '100%';
    container.style.height = `${height}px`;

    // Initialize chart - wait for container to have dimensions
    const initChart = () => {
      if (container.clientWidth === 0 || container.clientHeight === 0) {
        // Container not ready, retry on next frame
        requestAnimationFrame(initChart);
        return;
      }

      const chart = createChart(container, {
        width: container.clientWidth,
        height,
        layout: {
          background: { type: ColorType.Solid, color: '#0d0d0d' },
          textColor: '#f0efec',
          fontSize: 11,
          fontFamily: 'system-ui, -apple-system, sans-serif',
        },
        grid: {
          vertLines: { color: '#2c2c2a' },
          horzLines: { color: '#2c2c2a' },
        },
        crosshair: {
          mode: 1, // Normal
          vertLine: { color: '#898781', width: 1, style: LineStyle.Dotted },
          horzLine: { color: '#898781', width: 1, style: LineStyle.Dotted },
        },
        rightPriceScale: {
          borderColor: '#2c2c2a',
          scaleMargins: { top: 0.1, bottom: 0.1 },
          autoScale: true,
        },
        timeScale: {
          borderColor: '#2c2c2a',
          timeVisible: true,
          secondsVisible: false,
          borderVisible: true,
        },
        handleScroll: {
          mouseWheel: true,
          pressedMouseMove: true,
          horzTouchDrag: true,
          vertTouchDrag: true,
        },
        handleScale: {
          mouseWheel: true,
          pinch: true,
          axisDoubleClickReset: true,
        },
      });

      // Add candlestick series
      const candleSeries = chart.addCandlestickSeries({
        upColor: '#0ca30c',
        downColor: '#d03b3b',
        borderUpColor: '#0ca30c',
        borderDownColor: '#d03b3b',
        wickUpColor: '#0ca30c',
        wickDownColor: '#d03b3b',
        priceFormat: {
          type: 'price',
          precision: 2,
          minMove: 0.01,
        },
      });

      candleSeries.setData(chartData);

      chartRef.current = chart;
      candleSeriesRef.current = candleSeries;

      // Add indicator series if provided
      if (indicators) {
        addIndicatorSeries(chart, indicators);
      }

      // Handle resize
      const resizeObserver = new ResizeObserver(entries => {
        for (const entry of entries) {
          chart.applyOptions({ width: entry.contentRect.width });
        }
      });
      resizeObserver.observe(container);

      // Cleanup function
      return () => {
        resizeObserver.disconnect();
        indicatorSeriesRef.current.forEach(series => chart.removeSeries(series));
        indicatorSeriesRef.current.clear();
        chart.removeSeries(candleSeries);
        chart.remove();
        chartRef.current = null;
        candleSeriesRef.current = null;
      };
    };

    // Start initialization
    initChart();
  }, [height, canRender]);

  // Update data when it changes
  useEffect(() => {
    if (candleSeriesRef.current && chartData.length > 0) {
      candleSeriesRef.current.setData(chartData);
    }
    // Update indicator series
    if (indicators && chartRef.current) {
      updateIndicatorSeries(indicators);
    }
  }, [chartData, indicators]);

  const addIndicatorSeries = (chart: IChartApi, ind: IndicatorData) => {
    const colors = {
      ema: '#3987e5',
      sma: '#fab219',
      bollingerUpper: '#d95926',
      bollingerMiddle: '#3987e5',
      bollingerLower: '#d95926',
      macd: '#3987e5',
      macdSignal: '#fab219',
      rsi: '#1baf7a',
    };

    // EMA
    if (ind.ema && ind.ema.length > 0) {
      const series = chart.addLineSeries({
        color: colors.ema,
        lineWidth: 1,
        priceFormat: { type: 'price', precision: 2 },
        title: 'EMA',
      });
      series.setData(ind.ema.map((v, i) => ({ time: Math.floor(data[i]?.timestamp / 1000 || 0) as UTCTimestamp, value: v })));
      indicatorSeriesRef.current.set('ema', series);
    }

    // SMA
    if (ind.sma && ind.sma.length > 0) {
      const series = chart.addLineSeries({
        color: colors.sma,
        lineWidth: 1,
        priceFormat: { type: 'price', precision: 2 },
        title: 'SMA',
      });
      series.setData(ind.sma.map((v, i) => ({ time: Math.floor(data[i]?.timestamp / 1000 || 0) as UTCTimestamp, value: v })));
      indicatorSeriesRef.current.set('sma', series);
    }

    // Bollinger Bands
    if (ind.bollinger) {
      if (ind.bollinger.upper.length > 0) {
        const upper = chart.addLineSeries({
          color: colors.bollingerUpper,
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          priceFormat: { type: 'price', precision: 2 },
          title: 'BB Upper',
        });
        upper.setData(ind.bollinger.upper.map((v, i) => ({ time: Math.floor(data[i]?.timestamp / 1000 || 0) as UTCTimestamp, value: v })));
        indicatorSeriesRef.current.set('bb_upper', upper);
      }
      if (ind.bollinger.middle.length > 0) {
        const middle = chart.addLineSeries({
          color: colors.bollingerMiddle,
          lineWidth: 1,
          priceFormat: { type: 'price', precision: 2 },
          title: 'BB Middle',
        });
        middle.setData(ind.bollinger.middle.map((v, i) => ({ time: Math.floor(data[i]?.timestamp / 1000 || 0) as UTCTimestamp, value: v })));
        indicatorSeriesRef.current.set('bb_middle', middle);
      }
      if (ind.bollinger.lower.length > 0) {
        const lower = chart.addLineSeries({
          color: colors.bollingerLower,
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          priceFormat: { type: 'price', precision: 2 },
          title: 'BB Lower',
        });
        lower.setData(ind.bollinger.lower.map((v, i) => ({ time: Math.floor(data[i]?.timestamp / 1000 || 0) as UTCTimestamp, value: v })));
        indicatorSeriesRef.current.set('bb_lower', lower);
      }
    }
  };

  const updateIndicatorSeries = (ind: IndicatorData) => {
    const updateSeries = (key: string, values: number[]) => {
      const series = indicatorSeriesRef.current.get(key);
      if (series && values.length > 0) {
        series.setData(values.map((v, i) => ({ time: Math.floor(data[i]?.timestamp / 1000 || 0) as UTCTimestamp, value: v })));
      }
    };

    if (ind.ema) updateSeries('ema', ind.ema);
    if (ind.sma) updateSeries('sma', ind.sma);
    if (ind.bollinger) {
      if (ind.bollinger.upper) updateSeries('bb_upper', ind.bollinger.upper);
      if (ind.bollinger.middle) updateSeries('bb_middle', ind.bollinger.middle);
      if (ind.bollinger.lower) updateSeries('bb_lower', ind.bollinger.lower);
    }
  };

  return <div ref={containerRef} style={{ width: '100%', height }} />;
}