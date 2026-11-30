package com.cortex.invest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EtfRadarStockDto {
    private Integer rank;
    private String symbol;
    private String name;
    private String category;
    private String ticker;
    private Double cmp;
    private Double dayChangePct;
    private Double high52W;
    private Double low52W;
    private Double discountPct;
    private Double sma50;
    private Double sma200;
    private Double dist200SmaPct;
    private Double rsi14;
    private Boolean isOwned;
    private Double portfolioAvgPrice;
    private Integer portfolioQty;
    private Double portfolioMtmPct;
    private String portfolioStatus;
    private String signal;
    private String actionPlan;
    private String suggestedTranche;
}
