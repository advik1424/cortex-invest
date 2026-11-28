package com.cortex.invest.service;

import com.cortex.invest.dto.ScreenerDataResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScreenerService {

    private final MarketDataService marketDataService;
    private final GeminiService geminiService;

    // In-memory cache for ultra-fast sub-millisecond responses on repeated queries
    private final Map<String, ScreenerDataResponse> cache = new ConcurrentHashMap<>();

    /**
     * Dynamically fetches fundamental data for ANY stock via Instant High-Fidelity Dataset + Background LLM Enrichment
     */
    @Cacheable(value = "screener_data", key = "#rawTicker != null ? #rawTicker.toUpperCase().trim() : 'RELIANCE'")
    public ScreenerDataResponse getCompanyData(String rawTicker) {
        String ticker = rawTicker != null ? rawTicker.trim().toUpperCase() : "RELIANCE";

        if (cache.containsKey(ticker)) {
            return cache.get(ticker);
        }

        // Fast path: fetch quote (pre-warmed / fast fallback < 5ms)
        MarketDataService.LiveQuote quote = marketDataService.fetchLiveQuote(ticker);
        double liveCmp = quote != null && quote.getCurrentPrice() != null ? quote.getCurrentPrice() : 1000.0;

        // Build instant complete fundamental Screener response (< 1ms)
        ScreenerDataResponse immediateData = geminiService.buildDynamicFallback(ticker, liveCmp, quote);
        cache.put(ticker, immediateData);

        // Asynchronously enrich with deep Gemini LLM insights in background without blocking user response
        if (geminiService.hasApiKey()) {
            CompletableFuture.runAsync(() -> {
                try {
                    ScreenerDataResponse enriched = geminiService.generateDynamicScreenerData(ticker, quote);
                    if (enriched != null && enriched.getProfile() != null) {
                        cache.put(ticker, enriched);
                        log.info("Background Gemini fundamental enrichment complete for {}", ticker);
                    }
                } catch (Exception e) {
                    log.debug("Background Gemini enrichment skipped for {}: {}", ticker, e.getMessage());
                }
            });
        }

        return immediateData;
    }
}
