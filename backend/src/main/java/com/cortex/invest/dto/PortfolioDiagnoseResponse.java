package com.cortex.invest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PortfolioDiagnoseResponse {
    private Integer healthScore; // 0 to 100
    private String healthGrade;  // "🏆 GRADE A+ (MOAT COMPOUNDER)", "🟢 GRADE A", "🔴 GRADE C"
    private Double weightedRoe;  // Weighted Portfolio ROE %
    private Double weightedDebtToEquity; // Weighted Portfolio D/E ratio
    private String concentrationRiskAssessment;
    private String stressTestSummary; // Impact of -8% to -10% market crash
    private Double totalDeployCash;   // Total cash to deploy on Tranche 2/3
    private Double totalHarvestCash;  // Total cash unlocked from trimming
    private Double totalSalvageCash;  // Total cash salvaged from red flags
    private List<StockDiagnosis> categorizedHoldings;
    private List<String> rebalancingBlueprint;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StockDiagnosis {
        private String ticker;
        private String category; // Compounder, Cyclical, Dead Capital
        private String diagnosisReason;
        private String recommendation; // HOLD, ADD, TRIM, EXIT
        private Double weightPct;
        private Double actionCash;
        private String actionQtyStr;
        private Double newEstimatedAvgPrice;
    }
}
