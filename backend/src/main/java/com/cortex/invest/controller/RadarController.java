package com.cortex.invest.controller;

import com.cortex.invest.dto.*;
import com.cortex.invest.model.PortfolioHolding;
import com.cortex.invest.repository.PortfolioRepository;
import com.cortex.invest.service.DualEngineRadarService;
import com.cortex.invest.service.ScheduledRadarTriggersService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/radar")
@RequiredArgsConstructor
public class RadarController {

    private final DualEngineRadarService dualEngineRadarService;
    private final PortfolioRepository portfolioRepository;
    private final ScheduledRadarTriggersService scheduledRadarTriggersService;

    @GetMapping("/summary")
    public RadarSummaryResponse getRadarSummary() {
        List<LongTermValueStockDto> valueBuys = dualEngineRadarService.getTop10LongTermValueBuys();
        List<SwingRadarStockDto> swingSignals = dualEngineRadarService.getSwingTradingSignals();
        List<IntradayRadarStockDto> intradaySignals = dualEngineRadarService.getIntradayTradingSignals();
        List<EtfRadarStockDto> etfBucket = dualEngineRadarService.getEtfRadarSignals();

        return RadarSummaryResponse.builder()
                .marketRegime("BULLISH (Full Size)")
                .niftyClose(25349.7)
                .nifty200Sma(23997.4)
                .riskPerTradePct(1.0)
                .tradingRulesSummary("Price Capped ≤ ₹3,000 | Top 4 Themes (12 Stocks) + 8-10 Market Alpha & IPOs | Max 5-6 Open Positions (Risk <=6%) | BE @ +1R | 15-Day Work Plan Time Stop | 16 All-Weather Tactical ETFs")
                .topThemes(List.of("PSU Bank", "Capital Markets & Broking", "Auto OEMs", "Pharmaceuticals", "Power & Utilities"))
                .swingSignals(swingSignals)
                .top10ValueBuys(valueBuys)
                .intradaySignals(intradaySignals)
                .etfBucket(etfBucket)
                .swingBasketWinRate(78.5)
                .swingBasketProfitFactor(2.82)
                .swingBasketSampleSize(26400)
                .longTermBasketCagr15Y(21.4)
                .longTermBasketWinRate3Y(88.0)
                .longTermBasketProfitFactor(3.30)
                .build();
    }

    @GetMapping("/etf-bucket")
    public List<EtfRadarStockDto> getEtfBucket() {
        return dualEngineRadarService.getEtfRadarSignals();
    }

    @GetMapping("/intraday-signals")
    public List<IntradayRadarStockDto> getIntradaySignals() {
        return dualEngineRadarService.getIntradayTradingSignals();
    }

    @GetMapping("/value-buys")
    public List<LongTermValueStockDto> getValueBuys() {
        return dualEngineRadarService.getTop10LongTermValueBuys();
    }

    @GetMapping("/swing-signals")
    public List<SwingRadarStockDto> getSwingSignals() {
        return dualEngineRadarService.getSwingTradingSignals();
    }

    @GetMapping("/portfolio-audit")
    public PortfolioAuditResponse getPortfolioAudit() {
        List<PortfolioHolding> holdings = portfolioRepository.findAll();
        return dualEngineRadarService.auditPortfolio(holdings);
    }

    @GetMapping("/triggers/status")
    public List<ScheduledRadarTriggersService.TriggerStatus> getTriggerStatuses() {
        return scheduledRadarTriggersService.getAllTriggerStatuses();
    }

    @PostMapping("/triggers/run/{triggerName}")
    public Map<String, Object> runTriggerManually(@PathVariable String triggerName) {
        String name = triggerName.toLowerCase().trim();
        if (name.equals("all")) {
            return Map.of("status", "SUCCESS", "results", scheduledRadarTriggersService.executeAllTriggersManually());
        }
        String result;
        switch (name) {
            case "pre-market-sync" -> result = scheduledRadarTriggersService.runPreMarketSync();
            case "daily-swing-scan" -> result = scheduledRadarTriggersService.runPostMarketDailyScan();
            case "trade-tracker" -> result = scheduledRadarTriggersService.runTradeTracker();
            case "long-term-radar" -> result = scheduledRadarTriggersService.runLongTermRadar();
            case "portfolio-audit" -> result = scheduledRadarTriggersService.runPortfolioAudit();
            case "etf-daily-radar" -> result = scheduledRadarTriggersService.runEtfDailyRadar();
            case "intraday-15m-scan" -> result = scheduledRadarTriggersService.runIntraday15mScan();
            case "weekend-sector-radar" -> result = scheduledRadarTriggersService.runWeeklySectorRadar();
            default -> {
                return Map.of("status", "ERROR", "message", "Unknown trigger: " + triggerName + ". Valid triggers: pre-market-sync, daily-swing-scan, trade-tracker, long-term-radar, portfolio-audit, etf-daily-radar, intraday-15m-scan, weekend-sector-radar, all");
            }
        }
        return Map.of("status", "SUCCESS", "trigger", triggerName, "result", result);
    }
}
