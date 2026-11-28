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
public class PortfolioAuditResponse {
    private Double totalInvested;
    private Double totalCurrentValue;
    private Double netPnl;
    private Double netPnlPercentage;
    private Integer totalStocksAudited;
    private Integer redFlagCount;
    private Integer trancheOpportunitiesCount;
    private String executiveSummary;

    // Strengthened Institutional Portfolio Diagnostics (from AdvikSSS.gs)
    private Integer healthScore;                  // 0 to 100
    private String healthGrade;                   // "🏆 GRADE A+ (MOAT COMPOUNDER)", "🟢 GRADE A", "🔴 GRADE C"
    private Double weightedRoe;                   // Weighted Portfolio ROE %
    private Double weightedDebtToEquity;          // Weighted Portfolio D/E ratio
    private Double above200SmaPercentage;         // % of portfolio above 200 SMA
    private String maxSectorConcentration;        // "⚠️ OVERWEIGHT: Private Bank (38.2%)" or "✅ DIVERSIFIED"
    private Double totalDeployCash;               // Exact INR required for Tranche 2 & 3 dip buying
    private Double totalHarvestCash;              // Exact INR unlocked from trimming 25% on parabolic winners
    private Double totalSalvageCash;              // Exact INR rescued by liquidating red flags

    private List<PortfolioAuditItemDto> auditedHoldings;
}
