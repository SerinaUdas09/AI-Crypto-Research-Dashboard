import { useEffect, useRef, useMemo } from 'react';
import { createChart, IChartApi, ISeriesApi, LineStyle, ColorType, UTCTimestamp } from 'lightweight-charts';

interface IndicatorPanelProps {
  title: string;
  data: { time: number; value: number }[];
  height: number;
  color: string;
  secondaryData?: { time: number; value: number }[];
  secondaryColor?: string;
  histogramData?: { time: number; value: number }[];
  yMin?: number;
  yMax?: number;
  levels?: number[];
}

export function IndicatorPanel({
  title,
  data,
  height,
  color,
  secondaryData,
  secondaryColor,
  histogramData,
  yMin,
  yMax,
  levels,
}: IndicatorPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const secondarySeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const histogramSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);

  const chartData = useMemo(() => data
    .filter(d => d.value !== undefined && d.value !== null && !isNaN(d.value))
    .map(d => ({
      time: Math.floor(d.time / 1000) as UTCTimestamp,
      value: d.value,
    })), [data]);

  const secondaryChartData = useMemo(() =>
    (secondaryData || [])
      .filter(d => d.value !== undefined && d.value !== null && !isNaN(d.value))
      .map(d => ({
        time: Math.floor(d.time / 1000) as UTCTimestamp,
        value: d.value,
      })) || [], [secondaryData]);

  const histogramChartData = useMemo(() =>
    (histogramData || [])
      .filter(d => d.value !== undefined && d.value !== null && !isNaN(d.value))
      .map(d => ({
        time: Math.floor(d.time / 1000) as UTCTimestamp,
        value: d.value,
        color: d.value >= 0 ? '#0ca30c' : '#d03b3b',
      })) || [], [histogramData]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      width: container.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: '#0d0d0d' },
        textColor: '#898781',
        fontSize: 10,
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
        scaleMargins: { top: 0.1, bottom: 0.1 },
        autoScale: yMin === undefined && yMax === undefined,
        ...(yMin !== undefined && { minValue: yMin }),
        ...(yMax !== undefined && { maxValue: yMax }),
      },
      timeScale: {
        borderColor: '#2c2c2a',
        timeVisible: false,
        borderVisible: false,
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

    // Main series
    if (histogramData && histogramChartData.length > 0) {
      const histogramSeries = chart.addHistogramSeries({
        color: '#0ca30c',
        priceFormat: { type: 'price', precision: 2 },
        priceScaleId: 'left',
      });
      histogramSeries.setData(histogramChartData);
      histogramSeriesRef.current = histogramSeries;
    } else {
      const series = chart.addLineSeries({
        color,
        lineWidth: 1,
        priceFormat: { type: 'price', precision: 2 },
        priceScaleId: 'left',
      });
      series.setData(chartData);
      seriesRef.current = series;
    }

    // Secondary series (e.g., MACD signal line)
    if (secondaryData && secondaryChartData.length > 0 && secondaryColor) {
      const series = chart.addLineSeries({
        color: secondaryColor,
        lineWidth: 1,
        priceFormat: { type: 'price', precision: 2 },
        priceScaleId: 'left',
      });
      series.setData(secondaryChartData);
      secondarySeriesRef.current = series;
    }

    // Add level lines for RSI
    if (levels && levels.length > 0) {
      levels.forEach(level => {
        chart.addLineSeries({
          color: '#2c2c2a',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          priceFormat: { type: 'price', precision: 0 },
          priceScaleId: 'left',
        }).setData([{ time: Math.floor(data[0]?.time / 1000 || 0) as UTCTimestamp, value: level }]);
      });
    }

    chartRef.current = chart;

    const resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      if (seriesRef.current) chart.removeSeries(seriesRef.current);
      if (secondarySeriesRef.current) chart.removeSeries(secondarySeriesRef.current);
      if (histogramSeriesRef.current) chart.removeSeries(histogramSeriesRef.current);
      chart.remove();
      chartRef.current = null;
    };
  }, [height, color, secondaryColor, yMin, yMax, levels?.join(',')]);

  // Update data
  useEffect(() => {
    if (seriesRef.current && chartData.length > 0) {
      seriesRef.current.setData(chartData);
    }
    if (secondarySeriesRef.current && secondaryChartData.length > 0) {
      secondarySeriesRef.current.setData(secondaryChartData);
    }
    if (histogramSeriesRef.current && histogramChartData.length > 0) {
      histogramSeriesRef.current.setData(histogramChartData);
    }
  }, [chartData, secondaryChartData, histogramChartData]);

  return (
    <div className="panel overflow-hidden">
      <div className="panel-header py-2 px-3">
        <h3 className="text-sm font-medium text-terminal-textMuted">{title}</h3>
      </div>
      <div ref={containerRef} style={{ width: '100%', height }} />
    </div>
  );
}



