package com.cortex.invest.service;

import com.cortex.invest.dto.*;
import com.cortex.invest.model.PortfolioHolding;
import com.cortex.invest.repository.PortfolioRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PortfolioService {

    private final PortfolioRepository portfolioRepository;
    private final MarketDataService marketDataService;
    private final GeminiService geminiService;
    private final DualEngineRadarService dualEngineRadarService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public List<PortfolioHolding> getAllHoldings(String userEmail) {
        String cleanEmail = (userEmail != null && !userEmail.isBlank()) ? userEmail.trim().toLowerCase() : "guest@cortex.invest";
        List<PortfolioHolding> holdings = portfolioRepository.findByUserEmailIgnoreCase(cleanEmail);

        // Seed initial institutional benchmark portfolio if guest user is empty
        if (holdings.isEmpty() && (cleanEmail.equals("guest@cortex.invest") || cleanEmail.contains("guest") || cleanEmail.contains("trader"))) {
            try {
                portfolioRepository.save(PortfolioHolding.builder().ticker("RELIANCE").companyName("Reliance Industries Ltd").sector("Oil & Gas / Diversified").quantity(25).avgBuyPrice(1220.0).currentMarketPrice(1285.0).category("Compounder").userEmail(cleanEmail).build());
                portfolioRepository.save(PortfolioHolding.builder().ticker("HDFCBANK").companyName("HDFC Bank Ltd").sector("Private Bank").quantity(40).avgBuyPrice(1690.0).currentMarketPrice(1742.0).category("Compounder").userEmail(cleanEmail).build());
                portfolioRepository.save(PortfolioHolding.builder().ticker("TCS").companyName("Tata Consultancy Services Ltd").sector("Information Technology").quantity(15).avgBuyPrice(3620.0).currentMarketPrice(3520.0).category("Compounder").userEmail(cleanEmail).build());
                portfolioRepository.save(PortfolioHolding.builder().ticker("BEL").companyName("Bharat Electronics Ltd").sector("Defence & Aerospace").quantity(80).avgBuyPrice(260.0).currentMarketPrice(288.0).category("Compounder").userEmail(cleanEmail).build());
                holdings = portfolioRepository.findByUserEmailIgnoreCase(cleanEmail);
            } catch (Exception e) {
                log.warn("Could not seed default guest portfolio: {}", e.getMessage());
            }
        }

        // Dynamically update CMP with real live market quotes
        for (PortfolioHolding h : holdings) {
            try {
                MarketDataService.LiveQuote quote = marketDataService.fetchLiveQuote(h.getTicker());
                if (quote != null && quote.getCurrentPrice() != null && quote.getCurrentPrice() > 0) {
                    h.setCurrentMarketPrice(quote.getCurrentPrice());
                }
            } catch (Exception ignored) {}
        }
        return holdings;
    }

    public List<PortfolioHolding> getAllHoldings() {
        return getAllHoldings("guest@cortex.invest");
    }

    public PortfolioHolding addHolding(PortfolioHolding holding, String userEmail) {
        // Strip client-side timestamp IDs (e.g. Date.now() ~ 1.7e12) so JPA auto-generates DB IDs
        if (holding.getId() != null && holding.getId() > 1000000000L) {
            holding.setId(null);
        }
        if (userEmail != null && !userEmail.isBlank()) {
            holding.setUserEmail(userEmail.trim().toLowerCase());
        } else if (holding.getUserEmail() == null || holding.getUserEmail().isBlank()) {
            holding.setUserEmail("guest@cortex.invest");
        }
        if (holding.getCategory() == null || holding.getCategory().isBlank()) {
            holding.setCategory("Compounder");
        }
        // Fetch live quote for initial price if missing
        if (holding.getCurrentMarketPrice() == null || holding.getCurrentMarketPrice() == 0) {
            MarketDataService.LiveQuote quote = marketDataService.fetchLiveQuote(holding.getTicker());
            if (quote != null && quote.getCurrentPrice() != null) {
                holding.setCurrentMarketPrice(quote.getCurrentPrice());
            }
        }
        return portfolioRepository.save(holding);
    }

    public PortfolioHolding addHolding(PortfolioHolding holding) {
        return addHolding(holding, holding.getUserEmail());
    }

    @Transactional
    public void deleteHolding(Long id, String userEmail) {
        if (userEmail != null && !userEmail.isBlank()) {
            portfolioRepository.deleteByIdAndUserEmailIgnoreCase(id, userEmail.trim().toLowerCase());
        } else {
            portfolioRepository.deleteById(id);
        }
    }

    @Transactional
    public void deleteHolding(Long id) {
        portfolioRepository.deleteById(id);
    }

    public PortfolioDiagnoseResponse runPortfolioDiagnosis(String userEmail) {
        List<PortfolioHolding> holdings = getAllHoldings(userEmail);
        if (holdings.isEmpty()) {
            return PortfolioDiagnoseResponse.builder()
                    .healthScore(0)
                    .healthGrade("PORTFOLIO EMPTY")
                    .weightedRoe(0.0)
                    .weightedDebtToEquity(0.0)
                    .totalDeployCash(0.0)
                    .totalHarvestCash(0.0)
                    .totalSalvageCash(0.0)
                    .concentrationRiskAssessment("Your portfolio is currently empty. Add stocks to trigger a comprehensive AI health diagnosis.")
                    .stressTestSummary("No active positions to stress test.")
                    .categorizedHoldings(List.of())
                    .rebalancingBlueprint(List.of())
                    .build();
        }

        // Run deep institutional audit directly (AdvikSSS.gs parity)
        PortfolioAuditResponse audit = dualEngineRadarService.auditPortfolio(holdings);

        StringBuilder basketInfo = new StringBuilder();
        for (PortfolioAuditItemDto item : audit.getAuditedHoldings()) {
            basketInfo.append(String.format("Ticker: %s, Sector: %s, Invested: ₹%.1f, Current: ₹%.1f, PnL: %+.1f%%, Weight: %.1f%%, ROE: %.1f%%, D/E: %.2f, 200SMA-Dist: %+.1f%%, Rec: %s\n",
                    item.getSymbol(), item.getSector(), item.getInvestedAmount(), item.getCurrentValue(),
                    item.getPnlPercentage(), item.getWeightPct(), item.getRoe(), item.getDebtToEquity(),
                    item.getDist200SmaPct(), item.getSystemRecommendation()));
        }

        String systemPrompt = """
            You are the Chief Investment Officer analyzing a client's real investment basket using the AdvikSSS.gs institutional methodology.
            Diagnose the basket for:
            1. Overall Portfolio Health Score (0-100) and Health Grade.
            2. Sector Concentration & Risk Assessment.
            3. Stress Test: Expected impact of an 8% broad market correction.
            4. Categorize each holding into Compounder, Cyclical, or Dead Capital with specific action (HOLD, ADD, TRIM, EXIT).
            5. Actionable 4-step Rebalancing Blueprint.
            
            Return ONLY raw valid JSON (no markdown fences, no code blocks):
            {
              "healthScore": 76,
              "concentrationRiskAssessment": "...",
              "stressTestSummary": "...",
              "categorizedHoldings": [
                {
                  "ticker": "TICKER",
                  "category": "Compounder",
                  "diagnosisReason": "...",
                  "recommendation": "HOLD"
                }
              ],
              "rebalancingBlueprint": ["Step 1...", "Step 2..."]
            }
            """;

        String aiResponse = geminiService.callGeminiText(systemPrompt, basketInfo.toString());
        return parseOrSimulatePortfolio(holdings, aiResponse, audit);
    }

    private PortfolioDiagnoseResponse parseOrSimulatePortfolio(List<PortfolioHolding> holdings, String rawAi, PortfolioAuditResponse audit) {
        List<PortfolioDiagnoseResponse.StockDiagnosis> diagnosisList = new ArrayList<>();
        Map<String, PortfolioAuditItemDto> auditMap = new HashMap<>();
        for (PortfolioAuditItemDto item : audit.getAuditedHoldings()) {
            auditMap.put(item.getSymbol().toUpperCase().trim(), item);
        }

        if (rawAi != null) {
            try {
                String cleaned = rawAi.replaceAll("```json", "").replaceAll("```", "").trim();
                JsonNode root = objectMapper.readTree(cleaned);

                if (root.has("categorizedHoldings")) {
                    root.path("categorizedHoldings").forEach(n -> {
                        String sym = n.path("ticker").asText().toUpperCase().trim();
                        PortfolioAuditItemDto item = auditMap.get(sym);
                        diagnosisList.add(PortfolioDiagnoseResponse.StockDiagnosis.builder()
                                .ticker(sym)
                                .category(n.path("category").asText(item != null && item.getFundamentalHealth().contains("RED FLAG") ? "Dead Capital" : "Compounder"))
                                .diagnosisReason(n.path("diagnosisReason").asText(item != null ? item.getActionPlan() : "Institutional holding analysis."))
                                .recommendation(n.path("recommendation").asText(item != null ? item.getSystemRecommendation() : "HOLD"))
                                .weightPct(item != null ? item.getWeightPct() : 0.0)
                                .actionCash(item != null ? item.getActionCash() : 0.0)
                                .actionQtyStr(item != null ? item.getActionQtyStr() : "-")
                                .newEstimatedAvgPrice(item != null ? item.getNewEstimatedAvgPrice() : 0.0)
                                .build());
                    });
                }

                List<String> blueprint = new ArrayList<>();
                if (root.has("rebalancingBlueprint")) {
                    root.path("rebalancingBlueprint").forEach(b -> blueprint.add(b.asText()));
                }

                if (!diagnosisList.isEmpty()) {
                    return PortfolioDiagnoseResponse.builder()
                            .healthScore(root.path("healthScore").asInt(audit.getHealthScore()))
                            .healthGrade(audit.getHealthGrade())
                            .weightedRoe(audit.getWeightedRoe())
                            .weightedDebtToEquity(audit.getWeightedDebtToEquity())
                            .concentrationRiskAssessment(root.path("concentrationRiskAssessment").asText(audit.getMaxSectorConcentration()))
                            .stressTestSummary(root.path("stressTestSummary").asText(String.format("Under an 8%% broad index correction, this basket is modelled to draw down by approximately -%.1f%% based on %s above 200-SMA and %d red flags.",
                                    Math.round(8.0 * (audit.getAbove200SmaPercentage() >= 70.0 ? 0.72 : 1.15) * 10.0) / 10.0, audit.getAbove200SmaPercentage() + "%", audit.getRedFlagCount())))
                            .totalDeployCash(audit.getTotalDeployCash())
                            .totalHarvestCash(audit.getTotalHarvestCash())
                            .totalSalvageCash(audit.getTotalSalvageCash())
                            .categorizedHoldings(diagnosisList)
                            .rebalancingBlueprint(!blueprint.isEmpty() ? blueprint : buildDefaultBlueprint(audit))
                            .build();
                }
            } catch (Exception e) {
                log.warn("Failed to parse portfolio AI JSON: {}", e.getMessage());
            }
        }

        // Deterministic Institutional Diagnostics Fallback (AdvikSSS.gs parity)
        for (PortfolioAuditItemDto item : audit.getAuditedHoldings()) {
            String cat = item.getFundamentalHealth().contains("RED FLAG") ? "Dead Capital"
                    : (item.getRoe() >= 14.0 ? "Compounder" : "Cyclical");

            diagnosisList.add(PortfolioDiagnoseResponse.StockDiagnosis.builder()
                    .ticker(item.getSymbol())
                    .category(cat)
                    .diagnosisReason(item.getActionPlan())
                    .recommendation(item.getSystemRecommendation())
                    .weightPct(item.getWeightPct())
                    .actionCash(item.getActionCash())
                    .actionQtyStr(item.getActionQtyStr())
                    .newEstimatedAvgPrice(item.getNewEstimatedAvgPrice())
                    .build());
        }

        return PortfolioDiagnoseResponse.builder()
                .healthScore(audit.getHealthScore())
                .healthGrade(audit.getHealthGrade())
                .weightedRoe(audit.getWeightedRoe())
                .weightedDebtToEquity(audit.getWeightedDebtToEquity())
                .concentrationRiskAssessment(String.format("Total portfolio capital of ₹%,.0f across %d stocks. Sector Exposure: %s.",
                        audit.getTotalInvested(), audit.getTotalStocksAudited(), audit.getMaxSectorConcentration()))
                .stressTestSummary(String.format("Under an 8%% broad index correction, this basket is modelled to draw down by approximately -%.1f%% based on %.1f%% above 200-SMA and %d red flags.",
                        Math.round(8.0 * (audit.getAbove200SmaPercentage() >= 70.0 ? 0.72 : 1.15) * 10.0) / 10.0,
                        audit.getAbove200SmaPercentage(), audit.getRedFlagCount()))
                .totalDeployCash(audit.getTotalDeployCash())
                .totalHarvestCash(audit.getTotalHarvestCash())
                .totalSalvageCash(audit.getTotalSalvageCash())
                .categorizedHoldings(diagnosisList)
                .rebalancingBlueprint(buildDefaultBlueprint(audit))
                .build();
    }

    private List<String> buildDefaultBlueprint(PortfolioAuditResponse audit) {
        List<String> bp = new ArrayList<>();
        if (audit.getTotalDeployCash() != null && audit.getTotalDeployCash() > 0) {
            bp.add(String.format("Deploy Tranche capital of ₹%,.0f across quality compounders trading at deep 200 SMA support floors.", audit.getTotalDeployCash()));
        } else {
            bp.add("Maintain core positions with staged Tranche buy orders reserved for 200 SMA dips.");
        }

        if (audit.getTotalHarvestCash() != null && audit.getTotalHarvestCash() > 0) {
            bp.add(String.format("Harvest profit of ₹%,.0f by trimming 25%% allocation on parabolic overheated holdings.", audit.getTotalHarvestCash()));
        } else {
            bp.add("Let compounding winners run above 200 SMA with dynamic trailing stop loss triggers.");
        }

        if (audit.getTotalSalvageCash() != null && audit.getTotalSalvageCash() > 0) {
            bp.add(String.format("Salvage ₹%,.0f by liquidating high-debt or loss-making red flag holdings to eliminate capital destruction risk.", audit.getTotalSalvageCash()));
        } else {
            bp.add("Zero balance sheet red flags detected. Sovereign and monopoly moat foundation is intact.");
        }

        bp.add(String.format("Portfolio Risk: %s. Rebalance individual weights to remain strictly within the 20%% single-stock concentration ceiling.",
                audit.getMaxSectorConcentration() != null ? audit.getMaxSectorConcentration() : "DIVERSIFIED"));

        return bp;
    }

    public PortfolioDiagnoseResponse runPortfolioDiagnosis() {
        return runPortfolioDiagnosis("guest@cortex.invest");
    }

    public DiscussStockResponse discussIndividualStock(DiscussStockRequest req) {
        String ticker = req.getTicker() != null ? req.getTicker().toUpperCase().trim() : "STOCK";
        String companyName = req.getCompanyName() != null ? req.getCompanyName() : ticker;
        int qty = req.getQuantity() != null && req.getQuantity() > 0 ? req.getQuantity() : 10;
        double buyPrice = req.getAvgBuyPrice() != null && req.getAvgBuyPrice() > 0 ? req.getAvgBuyPrice() : 100.0;

        MarketDataService.LiveQuote quote = marketDataService.fetchLiveQuote(ticker);
        double cmp = (req.getCurrentMarketPrice() != null && req.getCurrentMarketPrice() > 0)
                ? req.getCurrentMarketPrice()
                : (quote != null && quote.getCurrentPrice() != null ? quote.getCurrentPrice() : buyPrice);

        double invested = buyPrice * qty;
        double currentVal = cmp * qty;
        double pnl = currentVal - invested;
        double pnlPct = invested > 0 ? (pnl / invested) * 100 : 0;
        String userQuery = req.getUserQuery() != null && !req.getUserQuery().isBlank()
                ? req.getUserQuery().trim()
                : "Aapka is holding par kya verdict hai? Should I hold, book profit, or average?";

        if (!geminiService.isFinancialQuery(userQuery)) {
            return DiscussStockResponse.builder()
                    .ticker(ticker)
                    .companyName(companyName)
                    .quantity(qty)
                    .avgBuyPrice(buyPrice)
                    .currentMarketPrice(cmp)
                    .investedAmount(invested)
                    .currentValue(currentVal)
                    .pnlAmount(pnl)
                    .pnlPercentage(pnlPct)
                    .holdingAction("SCOPE NOTICE")
                    .actionSummary("Query is outside financial and equity research scope.")
                    .userQuery(userQuery)
                    .userQueryAnswer(GeminiService.NON_FINANCIAL_WARNING)
                    .targetPrice12M(cmp)
                    .stopLossOrExitTrigger(cmp * 0.94)
                    .riskLevel("N/A")
                    .taxAndReallocationAdvice("Please submit financial, fundamental, or equity portfolio queries.")
                    .strategicBulletPoints(List.of(
                            "Inquiry filtered by domain guardrail",
                            "Cortex Invest AI is calibrated exclusively for Indian equities & portfolio risk",
                            "Submit inquiries regarding valuation, debt, concall updates, or position sizing"
                    ))
                    .timestamp(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm:ss")))
                    .build();
        }

        String systemPrompt = "You are an Institutional Senior Portfolio Advisor & Hedge Fund Manager specializing in Indian and global equities.";
        String userPrompt = String.format("""
            PORTFOLIO HOLDING PROFILE:
            - Stock: %s (%s)
            - Sector: %s
            - Quantity: %d shares
            - Average Buy Price: ₹%.2f
            - Current Market Price: ₹%.2f
            - Total Invested: ₹%.2f
            - Current Value: ₹%.2f
            - Unrealized P&L: ₹%.2f (%.2f%%)
            
            USER'S SPECIFIC QUESTION / DILEMMA:
            "%s"
            
            YOUR MANDATE:
            1. Solve the user's dilemma with an unambiguous, decisive action:
               - Choose holdingAction from: "HOLD (COMPOUNDER)", "ACCUMULATE ON DIP (TRANCHE 2)", "TRIM 50%% & LOCK GAINS", "IMMEDIATE EXIT (DEAD CAPITAL)".
            2. Provide an executive 'actionSummary' (1-2 sentences).
            3. Provide 'underperformanceReason': Deep, forensic explanation of why the stock is underperforming or consolidating (e.g. post-merger NIM compression, LDR normalization, FII sector rotation, raw material headwinds, cyclical lull).
            4. Provide 'patienceHorizon': Explicit recovery timeline (e.g. "Wait 2-3 Quarters for NIM inflection", "6-9 Months for order execution pickup").
            5. Provide 'newsAndCatalystsToTrack': Array of 3-4 specific operational metrics, concall checkpoints, or macroeconomic triggers to track.
            6. Directly and deeply address their question in 'userQueryAnswer' with exact mathematics, rationales, and trader psychological discipline.
            7. Provide 12-Month Target Price and Invalidation / Stop Loss price.
            8. Assess Risk Level ("LOW", "MODERATE", "HIGH").
            9. Provide Tax & Capital Reallocation Advice (e.g. STCG @ 20%% vs LTCG @ 12.5%% above ₹1.25L, and where to rotate capital if exiting/trimming).
            10. Provide 3-4 institutional strategic bullet points.
            
            Return ONLY raw valid JSON (no markdown fences, strictly raw JSON):
            {
              "holdingAction": "HOLD (COMPOUNDER)",
              "actionSummary": "Hold firmly for multi-quarter compounding; trailing stop loss at ₹%.2f.",
              "underperformanceReason": "Detailed root-cause analysis...",
              "patienceHorizon": "Wait 2-3 Quarters...",
              "newsAndCatalystsToTrack": [
                "Metric 1...",
                "Metric 2...",
                "Metric 3..."
              ],
              "userQueryAnswer": "Addressing your query: ...",
              "targetPrice12M": %.2f,
              "stopLossOrExitTrigger": %.2f,
              "riskLevel": "LOW",
              "taxAndReallocationAdvice": "Capital gains advisory: ...",
              "strategicBulletPoints": [
                "Point 1...",
                "Point 2...",
                "Point 3..."
              ]
            }
            """, companyName, ticker, req.getSector() != null ? req.getSector() : "Public Equities",
                qty, buyPrice, cmp, invested, currentVal, pnl, pnlPct,
                userQuery,
                cmp * 0.94, cmp * 1.25, cmp * 0.94
        );

        String rawAi = geminiService.callGeminiText(systemPrompt, userPrompt);
        if (rawAi != null) {
            try {
                String cleaned = rawAi.replaceAll("```json", "").replaceAll("```", "").trim();
                JsonNode root = objectMapper.readTree(cleaned);

                List<String> bullets = new ArrayList<>();
                if (root.has("strategicBulletPoints")) {
                    root.path("strategicBulletPoints").forEach(b -> bullets.add(b.asText()));
                }

                List<String> catalysts = new ArrayList<>();
                if (root.has("newsAndCatalystsToTrack")) {
                    root.path("newsAndCatalystsToTrack").forEach(c -> catalysts.add(c.asText()));
                }

                return DiscussStockResponse.builder()
                        .ticker(ticker)
                        .companyName(companyName)
                        .quantity(qty)
                        .avgBuyPrice(buyPrice)
                        .currentMarketPrice(cmp)
                        .investedAmount(invested)
                        .currentValue(currentVal)
                        .pnlAmount(pnl)
                        .pnlPercentage(pnlPct)
                        .holdingAction(root.path("holdingAction").asText(pnl >= 0 ? "HOLD (COMPOUNDER)" : "ACCUMULATE ON DIP (TRANCHE 2)"))
                        .actionSummary(root.path("actionSummary").asText("Institutional verdict generated based on risk-reward profile."))
                        .underperformanceReason(root.path("underperformanceReason").asText(null))
                        .patienceHorizon(root.path("patienceHorizon").asText("Wait 2-3 Quarters for fundamental thesis to play out"))
                        .newsAndCatalystsToTrack(!catalysts.isEmpty() ? catalysts : null)
                        .userQuery(userQuery)
                        .userQueryAnswer(root.path("userQueryAnswer").asText("Maintain disciplined position sizing aligned with portfolio risk rules."))
                        .targetPrice12M(root.path("targetPrice12M").asDouble(cmp * 1.25))
                        .stopLossOrExitTrigger(root.path("stopLossOrExitTrigger").asDouble(cmp * 0.94))
                        .riskLevel(root.path("riskLevel").asText("MODERATE"))
                        .taxAndReallocationAdvice(root.path("taxAndReallocationAdvice").asText("Optimize STCG/LTCG holding period before liquidation."))
                        .strategicBulletPoints(!bullets.isEmpty() ? bullets : List.of(
                                "Core position backed by structural tailwinds",
                                "Maintain stop loss trigger to protect capital",
                                "Review next quarterly concall for margin sustainability"
                        ))
                        .timestamp(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm:ss")))
                        .build();
            } catch (Exception e) {
                log.warn("Failed to parse stock discussion JSON: {}", e.getMessage());
            }
        }

        return buildDetailedDefaultDiscussion(ticker, companyName, qty, buyPrice, cmp, invested, currentVal, pnl, pnlPct, userQuery);
    }

    private DiscussStockResponse buildDetailedDefaultDiscussion(String ticker, String companyName, int qty,
                                                                 double buyPrice, double cmp, double invested,
                                                                 double currentVal, double pnl, double pnlPct,
                                                                 String userQuery) {
        boolean isProfit = pnl >= 0;
        String cleanTicker = ticker.toUpperCase().trim();

        // High conviction forensics for institutional bellwethers
        if (cleanTicker.equals("HDFCBANK")) {
            return DiscussStockResponse.builder()
                    .ticker(ticker)
                    .companyName(companyName)
                    .quantity(qty)
                    .avgBuyPrice(buyPrice)
                    .currentMarketPrice(cmp)
                    .investedAmount(invested)
                    .currentValue(currentVal)
                    .pnlAmount(pnl)
                    .pnlPercentage(pnlPct)
                    .holdingAction("CORE QUALITY ACCUMULATION (HOLD & ADD TRANCHE 2)")
                    .actionSummary("HDFC Bank is India's leading private lender with ₹19,510 Cr quarterly PAT. Drawdown is transient and balance-sheet driven; do NOT panic sell.")
                    .underperformanceReason("Post-merger integration of parent HDFC Ltd elevated Loan-to-Deposit Ratio (LDR ~101%), compressing Net Interest Margins (NIM down ~8 bps QoQ) while heavy FII index rebalancing created persistent supply overhang.")
                    .patienceHorizon("Wait 2 - 3 Quarters (Target H2 FY26) for balance sheet normalization and NIM bottoming.")
                    .newsAndCatalystsToTrack(List.of(
                            "Net Interest Margin (NIM) expansion trajectory crossing 3.55%",
                            "Credit-to-Deposit (LDR) ratio glide path declining below 88%",
                            "Deposit growth pacing ahead of loan advances (15%+ YoY required)",
                            "Foreign Institutional Investor (FII) private banking selling exhaustion"
                    ))
                    .userQuery(userQuery)
                    .userQueryAnswer(String.format("Regarding '%s': HDFC Bank is currently trading near historical valuation support (P/E ~18x vs 10-year median 24x). At CMP ₹%.2f (%+.2f%%), this is a multi-quarter value re-rating candidate. We recommend holding the core allocation and accumulating Tranche 2 on pullbacks.",
                            userQuery, cmp, pnlPct))
                    .targetPrice12M(Math.max(cmp * 1.28, 2050.0))
                    .stopLossOrExitTrigger(cmp * 0.91)
                    .riskLevel("LOW")
                    .taxAndReallocationAdvice("Hold for >12 months to qualify for LTCG (12.5% tax above ₹1.25L exemption). Do not churn quality banking moats prematurely into high-beta speculative names.")
                    .strategicBulletPoints(List.of(
                            "Unmatched domestic distribution moat with 8,800+ branches and sticky low-cost CASA base",
                            "Current valuation at 18x P/E offers substantial margin of safety against benchmark multiples",
                            "Incremental deposit accretion is outpacing loan growth, which will ignite margin expansion",
                            "Consensus institutional price targets from JP Morgan, Citi, and Jefferies range between ₹1,850 - ₹2,150"
                    ))
                    .timestamp(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm:ss")))
                    .build();
        }

        if (cleanTicker.equals("TCS") || cleanTicker.equals("INFY")) {
            return DiscussStockResponse.builder()
                    .ticker(ticker)
                    .companyName(companyName)
                    .quantity(qty)
                    .avgBuyPrice(buyPrice)
                    .currentMarketPrice(cmp)
                    .investedAmount(invested)
                    .currentValue(currentVal)
                    .pnlAmount(pnl)
                    .pnlPercentage(pnlPct)
                    .holdingAction("HOLD (CASH-FLOW COMPOUNDER)")
                    .actionSummary(companyName + " maintains premier free cash flow generation and >30% ROCE. Tech sector spending pause is bottoming.")
                    .underperformanceReason("Global enterprise discretionary IT spending deferrals across US and European BFSI verticals, combined with GCC in-sourcing concerns.")
                    .patienceHorizon("Wait 2 Quarters for US Federal Reserve rate-cut pass-through and enterprise tech budget revival.")
                    .newsAndCatalystsToTrack(List.of(
                            "Total Contract Value (TCV) net new order bookings in next quarterly concall",
                            "BFSI and cloud modernization deal renewals",
                            "Operating margin (EBIT) stability within 24%-26% band",
                            "US tech budget expansion reports"
                    ))
                    .userQuery(userQuery)
                    .userQueryAnswer(String.format("Regarding '%s': IT bellwether %s at CMP ₹%.2f is in consolidation. Dividends and buybacks provide downside floor. Hold core positions with trailing stop.",
                            userQuery, ticker, cmp))
                    .targetPrice12M(cmp * 1.22)
                    .stopLossOrExitTrigger(cmp * 0.93)
                    .riskLevel("LOW")
                    .taxAndReallocationAdvice("Hold for LTCG benefits. Dividends are taxed at slab rates; reinvest payouts into Stage-2 breakout leaders.")
                    .strategicBulletPoints(List.of(
                            "Negative working capital cycle with industry-leading dividend distribution",
                            "Generative AI consulting deal pipelines are ramping up",
                            "Safe haven during broad market volatility due to zero debt"
                    ))
                    .timestamp(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm:ss")))
                    .build();
        }

        String defaultAction = isProfit ? "HOLD (COMPOUNDER)" : (pnlPct < -15 ? "IMMEDIATE EXIT (DEAD CAPITAL)" : "ACCUMULATE ON DIP (TRANCHE 2)");
        String underperfReason = isProfit
                ? "Stock is demonstrating positive relative strength against the benchmark with constructive institutional accumulation."
                : (pnlPct < -15
                    ? "Structural momentum breakdown below key exponential moving averages accompanied by institutional distribution and multiple compression."
                    : "Temporary consolidation near primary Fibonacci support levels amidst sector-wide rotation.");

        String patience = isProfit
                ? "Hold for multi-quarter compounding; review at 12M horizon."
                : (pnlPct < -15 ? "Exit immediately — capital efficiency priority." : "Wait 1 - 2 Quarters for reversal confirmation above 21 EMA.");

        List<String> catalysts = List.of(
                "Quarterly revenue growth and operating margin (OPM) trajectory",
                "Promoter shareholding changes and FII/DII institutional net flows",
                "Breakout confirmation above the 50-day moving average volume weighted pivot",
                "Sectoral tailwinds and government policy/capex updates"
        );

        return DiscussStockResponse.builder()
                .ticker(ticker)
                .companyName(companyName)
                .quantity(qty)
                .avgBuyPrice(buyPrice)
                .currentMarketPrice(cmp)
                .investedAmount(invested)
                .currentValue(currentVal)
                .pnlAmount(pnl)
                .pnlPercentage(pnlPct)
                .holdingAction(defaultAction)
                .actionSummary(isProfit ? "Stock is outperforming with strong cash generation. Continue holding with trailing stop loss." : "Position requires strategic risk management. Protect downside before adding fresh capital.")
                .underperformanceReason(underperfReason)
                .patienceHorizon(patience)
                .newsAndCatalystsToTrack(catalysts)
                .userQuery(userQuery)
                .userQueryAnswer(String.format("Regarding '%s': Current position stands at ₹%.2f (%+.2f%%). Institutional verdict is '%s'. Protect downside with invalidation level at ₹%.2f.",
                        userQuery, pnl, pnlPct, defaultAction, cmp * 0.94))
                .targetPrice12M(cmp * (isProfit ? 1.28 : 1.15))
                .stopLossOrExitTrigger(cmp * 0.94)
                .riskLevel(isProfit ? "LOW" : (pnlPct < -15 ? "HIGH" : "MODERATE"))
                .taxAndReallocationAdvice("If sold under 12 months, STCG applies at 20%. If held >12 months, LTCG applies at 12.5% for gains above ₹1.25L. Consider reallocating into top-tier banking or auto compounders.")
                .strategicBulletPoints(List.of(
                        "Maintain position sizing within 8% of total portfolio capital",
                        "Trailing stop loss at ₹" + String.format("%.2f", cmp * 0.94) + " prevents sudden trend reversal loss",
                        "Capital efficiency dictates rotating non-performing assets into Stage-2 leaders"
                ))
                .timestamp(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm:ss")))
                .build();
    }
}
