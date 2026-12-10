import { useEffect, useRef, useMemo } from 'react';
import { createChart, IChartApi, LineStyle, ColorType, UTCTimestamp } from 'lightweight-charts';
import { RiskMetrics } from '../../contexts/DataContext';

interface RiskChartProps {
  metrics: RiskMetrics;
}

export function RiskChart({ metrics }: RiskChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  // Generate demo volatility data for the chart
  const volatilityData = useMemo(() => {
    const points = 100;
    const data: { time: UTCTimestamp; value: number }[] = [];
    const now = Date.now() / 1000;

    for (let i = points - 1; i >= 0; i--) {
      const baseVol = metrics.volatility_30d;
      const noise = (Math.random() - 0.5) * baseVol * 0.3;
      data.push({
        time: Math.floor(now - i * 86400) as UTCTimestamp,
        value: baseVol + noise,
      });
    }
    return data;
  }, [metrics.volatility_30d]);

  const drawdownData = useMemo(() => {
    const points = 100;
    const data: { time: UTCTimestamp; value: number }[] = [];
    const now = Date.now() / 1000;
    let peak = 100;

    for (let i = points - 1; i >= 0; i--) {
      const change = (Math.random() - 0.52) * 0.5;
      const value = peak + change;
      if (value > peak) peak = value;
      const dd = -((peak - value) / peak) * 100;
      data.push({
        time: Math.floor(now - i * 86400) as UTCTimestamp,
        value: dd,
      });
    }
    return data;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: 400,
      layout: {
        background: { type: ColorType.Solid, color: '#0d0d0d' },
        textColor: '#898781',
        fontSize: 11,
        fontFamily: 'system-ui, -apple-system, sans-serif',
      },
      grid: {
        vertLines: { color: '#2c2c2a' },
        horzLines: { color: '#2c2c2a' },
      },
      crosshair: {
        mode: 1,
        vertLine: { color: '#898781', width: 1, style: LineStyle.Dotted },
        horzLine: { color: '#898781', width: 1, style: LineStyle.Dotted },
      },
      rightPriceScale: {
        borderColor: '#2c2c2a',
        scaleMargins: { top: 0.1, bottom: 0.3 },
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

    // Volatility series
    const volSeries = chart.addLineSeries({
      color: '#3987e5',
      lineWidth: 2,
      priceFormat: { type: 'price', precision: 2 },
      title: 'Volatility %',
      priceScaleId: 'left',
    });
    volSeries.setData(volatilityData);

    // Drawdown series (on right scale)
    const ddSeries = chart.addLineSeries({
      color: '#d03b3b',
      lineWidth: 1,
      priceFormat: { type: 'price', precision: 2 },
      title: 'Drawdown %',
      priceScaleId: 'right',
    });
    ddSeries.setData(drawdownData);

    // Add zero line for drawdown
    chart.addLineSeries({
      color: '#2c2c2a',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      priceFormat: { type: 'price', precision: 0 },
      priceScaleId: 'right',
    }).setData([
      { time: drawdownData[0].time, value: 0 },
      { time: drawdownData[drawdownData.length - 1].time, value: 0 },
    ]);

    chartRef.current = chart;

    const resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, []);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}



