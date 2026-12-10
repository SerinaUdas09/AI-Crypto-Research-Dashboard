import { useEffect, useRef, useMemo } from 'react';
import { createChart, IChartApi, ISeriesApi, LineStyle, ColorType, UTCTimestamp } from 'lightweight-charts';
import { BacktestResult } from '../../contexts/DataContext';

interface EquityCurveChartProps {
  result: BacktestResult;
}

export function EquityCurveChart({ result }: EquityCurveChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const equitySeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const drawdownSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);

  // Generate demo equity curve data based on result
  const equityData = useMemo(() => {
    const points = 100;
    const data: { time: UTCTimestamp; value: number }[] = [];
    let equity = result.initial_capital;
    const dailyReturn = result.total_return / points;
    const volatility = Math.abs(dailyReturn) * 2;

    const startTime = new Date(result.start_date).getTime() / 1000;
    const endTime = new Date(result.end_date).getTime() / 1000;
    const timeStep = (endTime - startTime) / points;

    for (let i = 0; i <= points; i++) {
      const noise = (Math.random() - 0.5) * volatility;
      equity = equity + dailyReturn + noise;
      data.push({
        time: Math.floor(startTime + i * timeStep) as UTCTimestamp,
        value: equity,
      });
    }
    return data;
  }, [result]);

  const drawdownData = useMemo(() => {
    let peak = result.initial_capital;
    return equityData.map(d => {
      if (d.value > peak) peak = d.value;
      const dd = ((peak - d.value) / peak) * 100;
      return { time: d.time, value: -dd };
    });
  }, [equityData, result.initial_capital]);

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

    // Equity curve series
    const equitySeries = chart.addLineSeries({
      color: '#0ca30c',
      lineWidth: 2,
      priceFormat: {
        type: 'price',
        precision: 2,
        minMove: 0.01,
      },
      title: 'Equity',
    });
    equitySeries.setData(equityData);
    equitySeriesRef.current = equitySeries;

    // Drawdown area (on separate scale)
    const drawdownSeries = chart.addLineSeries({
      color: '#d03b3b',
      lineWidth: 1,
      lineStyle: LineStyle.Solid,
      priceFormat: {
        type: 'price',
        precision: 2,
        minMove: 0.01,
      },
      title: 'Drawdown %',
      priceScaleId: 'right',
    });
    drawdownSeries.setData(drawdownData);
    drawdownSeriesRef.current = drawdownSeries;

    // Add initial capital line
    chart.addLineSeries({
      color: '#2c2c2a',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      priceFormat: { type: 'price', precision: 2 },
      priceScaleId: 'left',
    }).setData([
      { time: equityData[0].time, value: result.initial_capital },
      { time: equityData[equityData.length - 1].time, value: result.initial_capital },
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
      chart.removeSeries(equitySeries);
      chart.removeSeries(drawdownSeries);
      chart.remove();
      chartRef.current = null;
    };
  }, [result.initial_capital]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}


