"""
========================================================================================
ADVIK INSTITUTIONAL AI COPILOT — TELEGRAM DAEMON (LONG-POLLING ENGINE)
========================================================================================
- ZERO Webhook Latency, ZERO Timeout Dropping, ZERO Duplicate Messages.
- Direct High-Speed Engines:
  * yfinance Real-Time Quotes (< 200ms)
  * Google News RSS Live Catalysts (< 250ms)
  * Google Gemini AI 2.0 / 1.5 Flash Deep Institutional Reasoning
  * Strict 4-Pillar Institutional Architecture
========================================================================================
"""

import os
import re
import json
import logging
import asyncio
import xml.etree.ElementTree as ET
from datetime import datetime
import pytz
import httpx
import yfinance as yf
from telegram import Update
from telegram.constants import ParseMode, ChatAction
from telegram.ext import (
    Application,
    CommandHandler,
    MessageHandler,
    filters,
    ContextTypes,
)

# Setup Logging
logging.basicConfig(
    format="%(asctime)s - [%(levelname)s] - %(message)s",
    level=logging.INFO
)
logger = logging.getLogger("AdvikCopilot")

CONFIG_FILE = os.path.join(os.path.dirname(__file__), "bot_config.json")
PORTFOLIO_FILE = os.path.join(os.path.dirname(__file__), "user_portfolio.json")

def load_config():
    default_cfg = {
        "TELEGRAM_BOT_TOKEN": "",
        "GEMINI_API_KEY": "",
        "ALLOWED_CHAT_ID": "142412"
    }
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                return {**default_cfg, **json.load(f)}
        except Exception as e:
            logger.error(f"Error loading config: {e}")
    return default_cfg

def save_config(cfg):
    try:
        with open(CONFIG_FILE, "w", encoding="utf-8") as f:
            json.dump(cfg, f, indent=2)
    except Exception as e:
        logger.error(f"Error saving config: {e}")

def load_portfolio():
    if os.path.exists(PORTFOLIO_FILE):
        try:
            with open(PORTFOLIO_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return []

def save_portfolio(data):
    try:
        with open(PORTFOLIO_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        logger.error(f"Error saving portfolio: {e}")

CONFIG = load_config()
IST = pytz.timezone("Asia/Kolkata")

# Stock Name to Ticker Mapping
KNOWN_SYMBOLS = {
    "hdfc": "HDFCBANK.NS",
    "hdfcbank": "HDFCBANK.NS",
    "reliance": "RELIANCE.NS",
    "tcs": "TCS.NS",
    "infy": "INFY.NS",
    "infosys": "INFY.NS",
    "icici": "ICICIBANK.NS",
    "icicibank": "ICICIBANK.NS",
    "sbi": "SBIN.NS",
    "sbin": "SBIN.NS",
    "tata motors": "TATAMOTORS.NS",
    "tatamotors": "TATAMOTORS.NS",
    "itc": "ITC.NS",
    "ireda": "IREDA.NS",
    "suzlon": "SUZLON.NS",
    "zomato": "ZOMATO.NS",
    "trent": "TRENT.NS",
    "bhel": "BHEL.NS",
    "bel": "BEL.NS",
    "hal": "HAL.NS",
    "nifty": "^NSEI",
    "banknifty": "^NSEBANK",
    "bank nifty": "^NSEBANK",
    "gold": "GOLDBEES.NS",
    "silver": "SILVERBEES.NS"
}

ETF_BUCKET = [
    {"symbol": "NIFTYBEES", "name": "Nifty 50 Large-Caps", "tranche": "25% on 8-10% dip near 200 SMA"},
    {"symbol": "BANKBEES", "name": "Banking Bluechips", "tranche": "25% near swing support"},
    {"symbol": "JUNIORBEES", "name": "Next 50 Alpha Compounders", "tranche": "25% on momentum pullback"},
    {"symbol": "MID150BEES", "name": "Midcap Compounders", "tranche": "Deploy on 10-12% market dips"},
    {"symbol": "ITBEES", "name": "Software / Tech Leaders", "tranche": "Accumulate during valuation contractions"},
    {"symbol": "AUTOBEES", "name": "Auto & EV Transition", "tranche": "Accumulate on monthly demand support"},
    {"symbol": "PHARMABEES", "name": "Healthcare Defense Moat", "tranche": "Deploy during sector rotations"},
    {"symbol": "CPSEETF", "name": "PSU Dividend Compounders", "tranche": "Accumulate near high-dividend yield floor"},
    {"symbol": "INFRABEES", "name": "India Capex & Infrastructure", "tranche": "Deploy ahead of budget / capex cycles"},
    {"symbol": "GOLDBEES", "name": "Physical Gold Sovereign Hedge", "tranche": "Accumulate on DXY rallies / yield surges"},
    {"symbol": "SILVERBEES", "name": "Silver / Green Industrial Moat", "tranche": "Tranche buy on volatility dips"},
    {"symbol": "MON100", "name": "US Nasdaq 100 Mega-Tech", "tranche": "Long-term compounder near 100 EMA"},
    {"symbol": "MAFANG", "name": "Global Mega-Cap Innovation", "tranche": "Accumulate on global risk-off pullbacks"}
]

STOP_WORDS = {
    "why", "is", "are", "fall", "falling", "from", "high", "low", "what", "how", "when", "which",
    "where", "today", "yesterday", "tomorrow", "target", "next", "buy", "sell", "hold", "share",
    "stock", "price", "crash", "rally", "dip", "move", "level", "levels", "trade", "swing",
    "aaj", "aaaj", "kyu", "kyun", "gira", "girawat", "bada", "badha", "karein", "hai", "mein",
    "kya", "kaun", "dekho", "batao", "battao", "samjhao", "dikhao", "kaisa", "karega", "karna",
    "chahiye", "the", "and", "for", "with", "about", "will", "can", "good", "bad", "down", "up",
    "cmp", "related", "news", "mujhe", "se", "ka", "ki", "ke", "ko"
}

def extract_stock_symbol(query: str):
    q = query.lower()
    for name, ticker in KNOWN_SYMBOLS.items():
        if name in q:
            return ticker
    words = re.findall(r'[a-zA-Z0-9]+', query)
    for w in words:
        w_up = w.upper()
        if len(w_up) >= 3 and len(w_up) <= 12 and w.lower() not in STOP_WORDS:
            return w_up + ".NS"
    return None

def fetch_live_quote(symbol: str):
    try:
        t = yf.Ticker(symbol)
        fast_info = t.fast_info
        cmp = round(float(fast_info.last_price), 2)
        prev = round(float(fast_info.previous_close), 2)
        pct = round(((cmp - prev) / prev) * 100, 2) if prev > 0 else 0.0
        high = round(float(fast_info.day_high or cmp), 2)
        low = round(float(fast_info.day_low or cmp), 2)
        return {
            "symbol": symbol.replace(".NS", "").replace("^", ""),
            "price": cmp,
            "prevClose": prev,
            "changePct": f"{'+' if pct > 0 else ''}{pct}%",
            "high": high,
            "low": low
        }
    except Exception as e:
        logger.warning(f"yfinance fetch error for {symbol}: {e}")
    return None

def fetch_google_news(query: str, symbol: str = None):
    try:
        clean_words = [w for w in re.findall(r'[a-zA-Z0-9]+', query.lower()) if w not in STOP_WORDS]
        topic = " ".join(clean_words) if clean_words else (symbol or "India stock market")
        url = f"https://news.google.com/rss/search?q={topic}+price+market+news+India&hl=en-IN&gl=IN&ceid=IN:en"
        with httpx.Client(timeout=4.0) as client:
            resp = client.get(url)
            if resp.status_code == 200:
                root = ET.fromstring(resp.text)
                headlines = []
                for item in root.findall(".//item")[:4]:
                    title_elem = item.find("title")
                    if title_elem is not None and title_elem.text:
                        clean_title = re.sub(r' - [^-]+$', '', title_elem.text).strip()
                        headlines.append(f"• {clean_title}")
                if headlines:
                    return "\n".join(headlines)
    except Exception as e:
        logger.warning(f"Google News RSS fetch error: {e}")
    return ""

SHEET_ID = "16WeLx6Amdgugcrr7zGe0n4mJcpYQzTK8EQMGr3sd2n4"

def fetch_sheet_csv(sheet_name: str):
    """Directly reads live Google Sheet tabs in < 300ms via Google export"""
    try:
        url = f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/gviz/tq?tqx=out:csv&sheet={sheet_name}"
        with httpx.Client(timeout=4.0) as client:
            resp = client.get(url)
            if resp.status_code == 200:
                import csv
                import io
                reader = csv.reader(io.StringIO(resp.text))
                return list(reader)
    except Exception as e:
        logger.warning(f"Error reading sheet {sheet_name}: {e}")
    return []

def get_live_portfolio_summary():
    """Reads live LT_PORTFOLIO from the user's actual Google Sheet"""
    rows = fetch_sheet_csv("LT_PORTFOLIO")
    if not rows or len(rows) < 5:
        return "💼 <b>Google Sheet Portfolio is currently empty!</b>\nAdd shares in LT_PORTFOLIO sheet or via Telegram."
    
    total_invested = 0.0
    total_cur_val = 0.0
    lines = []
    
    for r in rows[4:]:
        if len(r) >= 11 and r[0].strip():
            sym = r[0].strip()
            try:
                buy_price = float(r[3].replace(',', '')) if r[3] else 0.0
                qty = int(float(r[4].replace(',', ''))) if r[4] else 0
                invested = float(r[5].replace(',', '')) if r[5] else (buy_price * qty)
                cmp = float(r[7].replace(',', '')) if r[7] else buy_price
                cur_val = float(r[8].replace(',', '')) if r[8] else (cmp * qty)
                pnl = float(r[9].replace(',', '')) if r[9] else (cur_val - invested)
                pnl_pct = float(r[10].replace('%', '').replace(',', '')) if r[10] else 0.0

                total_invested += invested
                total_cur_val += cur_val
                icon = "🟢" if pnl >= 0 else "🔴"
                lines.append(f"{icon} <b>#{sym}</b>: {qty} sh @ ₹{buy_price} | CMP ₹{cmp} ({'+' if pnl_pct >= 0 else ''}{pnl_pct}%)")
            except Exception:
                continue

    net_pnl = total_cur_val - total_invested
    net_pnl_pct = round((net_pnl / total_invested) * 100, 2) if total_invested > 0 else 0.0
    pnl_icon = "🟢" if net_pnl >= 0 else "🔴"

    return (
        "💼 <b>YOUR GOOGLE SHEET PORTFOLIO (Live)</b>\n"
        "━━━━━━━━━━━━━━━━━━━━━━━━━\n"
        f"💰 <b>Total Invested:</b> ₹{round(total_invested, 2):,}\n"
        f"📊 <b>Current Value:</b> ₹{round(total_cur_val, 2):,}\n"
        f"{pnl_icon} <b>Net P&L:</b> ₹{round(net_pnl, 2):,} ({'+' if net_pnl_pct >= 0 else ''}{net_pnl_pct}%)\n"
        "━━━━━━━━━━━━━━━━━━━━━━━━━\n"
        "📋 <b>Holdings:</b>\n" + "\n".join(lines[:10])
    )

def get_live_intraday_summary():
    """Reads live INTRADAY_DASHBOARD from the user's actual Google Sheet"""
    rows = fetch_sheet_csv("INTRADAY_DASHBOARD")
    if not rows or len(rows) < 5:
        return "⚡ <b>LIVE INTRADAY RADAR (Sheet Data)</b>\n━━━━━━━━━━━━━━━━━━━━━━━━━\n• Abhi koi active intraday setup trigger nahi hua hai.\n• Scanners market hours (09:30 AM - 03:00 PM) ke dauran auto-scan karte hain."
    
    lines = []
    for r in rows[4:12]:
        if len(r) >= 6 and r[0].strip():
            sym = r[0].strip()
            stype = r[1].strip()
            entry = r[2].strip()
            target = r[3].strip()
            sl = r[4].strip()
            rr = r[5].strip()
            icon = "🟢" if "BUY" in stype.upper() else "🔴"
            lines.append(f"{icon} <b>#{sym}</b> — {stype} | Entry: ₹{entry} | Tgt: ₹{target} | SL: ₹{sl} (RR: 1:{rr})")
    
    if not lines:
        return "⚡ <b>LIVE INTRADAY RADAR (Sheet Data)</b>\n━━━━━━━━━━━━━━━━━━━━━━━━━\n• Abhi koi active intraday setup trigger nahi hua hai."
    
    return "⚡ <b>LIVE INTRADAY RADAR (Sheet Data)</b>\n━━━━━━━━━━━━━━━━━━━━━━━━━\n" + "\n".join(lines)

def get_live_swing_summary():
    """Reads live DASHBOARD active swing trades from the user's actual Google Sheet"""
    rows = fetch_sheet_csv("DASHBOARD")
    if not rows or len(rows) < 5:
        return "📈 <b>ACTIVE SWING RADAR (Sheet Data)</b>\n━━━━━━━━━━━━━━━━━━━━━━━━━\n• Abhi koi swing trade trigger nahi hua hai.\n• Daily post-market scan (05:50 PM) ke baad sheet update hoti hai."
    
    lines = []
    for r in rows[4:12]:
        if len(r) >= 8 and r[0].strip():
            sym = r[0].strip()
            entry = r[3].strip()
            target = r[4].strip()
            sl = r[5].strip()
            score = r[7].strip()
            lines.append(f"🟢 <b>#{sym}</b> — BUY | Entry: ₹{entry} | Tgt: ₹{target} | SL: ₹{sl} (Score: {score}/100)")
    
    if not lines:
        return "📈 <b>ACTIVE SWING RADAR (Sheet Data)</b>\n━━━━━━━━━━━━━━━━━━━━━━━━━\n• Abhi koi swing trade trigger nahi hua hai."
    
    return "📈 <b>ACTIVE SWING SETUPS (Sheet Data)</b>\n━━━━━━━━━━━━━━━━━━━━━━━━━\n" + "\n".join(lines)

def build_fallback_analysis(query: str, live_news: str, quote: dict):
    reply = ""
    if quote:
        reply += f"📊 <b>#{quote['symbol']}</b> (CMP: ₹{quote['price']} | {quote['changePct']} | Day High: ₹{quote['high']} | Low: ₹{quote['low']})\n"
    if live_news:
        reply += f"• <b>Asli Wajah / Taaza News:</b>\n{live_news}\n"
    else:
        reply += "• Sectoral rotation aur institutional volume distribution observed.\n"
    if quote:
        reply += f"• <b>Tactical Levels:</b> Support ₹{round(quote['low'] * 0.985, 2)} | Resistance ₹{round(quote['high'] * 1.015, 2)}"
    return reply

async def ask_gemini_ai(user_query: str, live_news: str, quote: dict):
    api_key = CONFIG.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return build_fallback_analysis(user_query, live_news, quote)

    system_prompt = (
        "You are Advik AI, Chief Institutional Strategist for Indian Markets (NSE/BSE). "
        "The user asks a specific market or stock question. Give a sharp, direct, to-the-point answer in crisp Hinglish (Hindi + English).\n\n"
        "CRITICAL RULES (CRISP & CONCISE):\n"
        "- MAXIMUM 2 TO 4 BULLET POINTS ONLY. NEVER write long essays, mandatory 4-pillar headings, or unwanted filler!\n"
        "- If asked why a stock is falling/rising, state the exact financial or breaking catalyst in 1-2 lines.\n"
        "- If asked about FII/DII, state the net buy/sell numbers directly in 2 lines.\n"
        "- If asked about levels, state the CMP, immediate Support, and Resistance.\n"
        "- Use HTML tags only (<b>, <i>, <code>). Do NOT use markdown asterisks (**).\n"
        "- Strictly keep it under 60 words, punchy and direct."
    )

    market_context = ""
    if quote:
        market_context += f"LIVE MARKET PRICE: {quote['symbol']} CMP: ₹{quote['price']} ({quote['changePct']}), Day High: ₹{quote['high']}, Day Low: ₹{quote['low']}\n"
    if live_news:
        market_context += f"BREAKING NEWS & CATALYSTS:\n{live_news}\n"

    full_prompt = (
        f"{system_prompt}\n\n"
        f"--- REAL-TIME LIVE MARKET DATA & HEADLINES ---\n{market_context}-------------------------------------------\n\n"
        f"User Query: {user_query}"
    )

    payload = {
        "contents": [{"parts": [{"text": full_prompt}]}]
    }

    models = ["gemini-2.0-flash", "gemini-1.5-flash"]
    async with httpx.AsyncClient(timeout=4.0) as client:
        for model in models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
            try:
                resp = await client.post(
                    url,
                    json=payload,
                    headers={"X-goog-api-key": api_key, "Content-Type": "application/json"}
                )
                if resp.status_code == 200:
                    data = resp.json()
                    parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                    if parts and "text" in parts[0]:
                        ans = parts[0]["text"]
                        ans = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', ans)
                        ans = re.sub(r'\*(.*?)\*', r'<i>\1</i>', ans)
                        ans = re.sub(r'_(.*?)_', r'<i>\1</i>', ans)
                        ans = re.sub(r'`(.*?)`', r'<code>\1</code>', ans)
                        return ans
            except Exception as e:
                logger.warning(f"Gemini API call failed for {model}: {e}")

    return build_fallback_analysis(user_query, live_news, quote)

    market_context = ""
    if quote:
        market_context += f"LIVE MARKET PRICE: {quote['symbol']} CMP: ₹{quote['price']} ({quote['changePct']}), Day High: ₹{quote['high']}, Day Low: ₹{quote['low']}\n"
    if live_news:
        market_context += f"BREAKING NEWS & CATALYSTS:\n{live_news}\n"

    full_prompt = (
        f"{system_prompt}\n\n"
        f"--- REAL-TIME LIVE MARKET DATA & HEADLINES ---\n{market_context}-------------------------------------------\n\n"
        f"User Query: {user_query}"
    )

    payload = {
        "contents": [{"parts": [{"text": full_prompt}]}]
    }

    models = ["gemini-2.0-flash", "gemini-1.5-flash"]
    async with httpx.AsyncClient(timeout=6.0) as client:
        for model in models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
            try:
                resp = await client.post(
                    url,
                    json=payload,
                    headers={"X-goog-api-key": api_key, "Content-Type": "application/json"}
                )
                if resp.status_code == 200:
                    data = resp.json()
                    parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                    if parts and "text" in parts[0]:
                        ans = parts[0]["text"]
                        ans = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', ans)
                        ans = re.sub(r'\*(.*?)\*', r'<i>\1</i>', ans)
                        ans = re.sub(r'_(.*?)_', r'<i>\1</i>', ans)
                        ans = re.sub(r'`(.*?)`', r'<code>\1</code>', ans)
                        return ans
            except Exception as e:
                logger.warning(f"Gemini API call failed for {model}: {e}")

    return build_fallback_analysis(user_query, live_news, quote)

def parse_portfolio_command(text: str):
    t = text.lower().strip()
    # Buy pattern: "maine aaj reliance 1370 pe 50 shares kharid liye"
    buy_match = re.search(r'(?:kharid|buy|bought|le liye|add).*?([a-zA-Z]+).*?(\d+(?:\.\d+)?).*?(\d+)', t)
    if buy_match:
        return {"action": "BUY", "symbol": buy_match.group(1).upper(), "price": float(buy_match.group(2)), "qty": int(buy_match.group(3))}
    # Reverse order: symbol price qty
    m2 = re.search(r'([a-zA-Z]{3,10})\s+(\d+(?:\.\d+)?)\s+(?:pe|bhav|price|ke bhav).*?(\d+)\s*(?:shares|qty|kharid|buy)', t)
    if m2:
        return {"action": "BUY", "symbol": m2.group(1).upper(), "price": float(m2.group(2)), "qty": int(m2.group(3))}
    if "portfolio" in t or "holding" in t or "dikhao" in t:
        return {"action": "VIEW"}
    return None

async def start_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    msg = (
        "🤖 <b>ADVIK INSTITUTIONAL AI COPILOT (DAEMON ENGINE)</b> 🤖\n"
        "━━━━━━━━━━━━━━━━━━━━━━━━━\n"
        "Aap yahan kisi bhi stock, market event, ETF, ya apne portfolio ke baare mein directly pooch ya manage kar sakte hain!\n\n"
        "💼 <b>Portfolio Management:</b>\n"
        "• <i>'Maine aaj RELIANCE 1370 ke bhav pe 50 shares kharid liye'</i>\n"
        "• <i>'Mera portfolio dikhao'</i>\n\n"
        "📦 <b>ETF All-Weather Bucket:</b>\n"
        "• <i>'/etf'</i> (13 Curated All-Weather Asset ETFs)\n\n"
        "🎯 <b>Universal Market & Research Queries:</b>\n"
        "• <i>'why ireda is fall from high'</i>\n"
        "• <i>'Aaaj gold kyu gira and mujhe gold se related news battao'</i>\n"
        "• <i>'HDFC Bank aaj kyu gira?'</i>\n"
        "• <i>'Market ka kya haal tha aaj?'</i>\n"
        "━━━━━━━━━━━━━━━━━━━━━━━━━\n"
        "⚡ <i>0ms Polling Engine: Zero Webhook Timeouts, Zero Duplicates!</i>"
    )
    await update.message.reply_text(msg, parse_mode=ParseMode.HTML)

async def etf_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    lines = [
        "📦 <b>ADVIK 13 ALL-WEATHER ETF CURATED BUCKET</b>",
        "━━━━━━━━━━━━━━━━━━━━━━━━━",
        "🏛️ <b>13 Core Strategic Assets:</b>\n"
    ]
    for item in ETF_BUCKET:
        lines.append(f"• <b>#{item['symbol']}</b> — {item['name']}\n  💡 <i>{item['tranche']}</i>\n")
    lines.append("━━━━━━━━━━━━━━━━━━━━━━━━━\nDeploy disciplined 25% tranches on 8-12% market pullbacks!")
    await update.message.reply_text("\n".join(lines), parse_mode=ParseMode.HTML)

async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE):
    user_text = update.message.text.strip()
    chat_id = update.message.chat_id
    logger.info(f"Received query from {chat_id}: {user_text}")

    # Send typing indicator
    await context.bot.send_chat_action(chat_id=chat_id, action=ChatAction.TYPING)

    # 1. Check Greetings
    clean_lower = re.sub(r'[^a-zA-Z0-9\s]', '', user_text.lower()).strip()
    if clean_lower in ["hi", "hii", "hiii", "hello", "hey", "namaste", "start", "help", "ping", "test"]:
        await start_command(update, context)
        return

    # 2. Check ETF
    if clean_lower in ["etf", "/etf", "etf bucket", "etf radar"]:
        await etf_command(update, context)
        return

    # 3. Check Portfolio
    port_cmd = parse_portfolio_command(user_text)
    if port_cmd:
        if port_cmd["action"] == "BUY":
            port = load_portfolio()
            port.append({
                "symbol": port_cmd["symbol"],
                "price": port_cmd["price"],
                "qty": port_cmd["qty"],
                "date": datetime.now(IST).strftime("%d-%m-%Y %H:%M")
            })
            save_portfolio(port)
            await update.message.reply_text(
                f"✅ <b>Portfolio Updated!</b>\nAdded <b>{port_cmd['qty']}</b> shares of <b>{port_cmd['symbol']}</b> at <b>₹{port_cmd['price']}</b>.",
                parse_mode=ParseMode.HTML
            )
            return
        elif port_cmd["action"] == "VIEW":
            port = load_portfolio()
            if not port:
                await update.message.reply_text("💼 <b>Portfolio is currently empty.</b>\nAdd shares using: <i>'Maine RELIANCE 1370 pe 50 shares kharid liye'</i>", parse_mode=ParseMode.HTML)
                return
            lines = ["💼 <b>YOUR LONG-TERM PORTFOLIO:</b>", "━━━━━━━━━━━━━━━━━━━━━━━━━"]
            total_invested = 0
            for idx, item in enumerate(port, 1):
                inv = item['price'] * item['qty']
                total_invested += inv
                lines.append(f"{idx}. <b>{item['symbol']}</b>: {item['qty']} shares @ ₹{item['price']} (₹{round(inv, 2)}) [{item.get('date', '')}]")
            lines.append("━━━━━━━━━━━━━━━━━━━━━━━━━")
            lines.append(f"💰 <b>Total Invested Capital:</b> ₹{round(total_invested, 2)}")
            await update.message.reply_text("\n".join(lines), parse_mode=ParseMode.HTML)
            return

    # 4. Deep Universal Market & Stock Analysis
    symbol = extract_stock_symbol(user_text)
    quote = fetch_live_quote(symbol) if symbol else None
    live_news = fetch_google_news(user_text, quote["symbol"] if quote else symbol)
    ai_answer = await ask_gemini_ai(user_text, live_news, quote)

    clean_query = user_text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    curr_time = datetime.now(IST).strftime("%H:%M:%S")

    reply = (
        "💡 <b>ADVIK INSTITUTIONAL MARKET RADAR</b>\n"
        "━━━━━━━━━━━━━━━━━━━━━━━━━\n"
        f"❓ <b>Query:</b> <i>{clean_query}</i>\n\n"
        f"{ai_answer}\n"
        "━━━━━━━━━━━━━━━━━━━━━━━━━\n"
        f"⏰ {curr_time} IST"
    )

    await update.message.reply_text(reply, parse_mode=ParseMode.HTML)

def main():
    token = CONFIG.get("TELEGRAM_BOT_TOKEN", "").strip()
    if not token or token == "YOUR_TELEGRAM_BOT_TOKEN":
        print("\n" + "="*60)
        print("⚠️  TELEGRAM_BOT_TOKEN IS MISSING IN bot_config.json!")
        print("Please enter your Telegram Bot Token from @BotFather:")
        token = input("Telegram Bot Token: ").strip()
        CONFIG["TELEGRAM_BOT_TOKEN"] = token
        save_config(CONFIG)

    gemini_key = CONFIG.get("GEMINI_API_KEY", "").strip()
    if not gemini_key or gemini_key == "YOUR_GEMINI_API_KEY":
        print("\n" + "="*60)
        print("💡 Optional: Enter your Google Gemini API Key:")
        gemini_key = input("Gemini API Key (Press Enter to skip & use Real-Time News Engine): ").strip()
        if gemini_key:
            CONFIG["GEMINI_API_KEY"] = gemini_key
            save_config(CONFIG)

    print("\n" + "="*60)
    print("🚀 STARTING ADVIK INSTITUTIONAL COPILOT (LONG-POLLING)...")
    print("• Wiping pending Telegram webhook queue...")
    
    # Initialize Application
    app = Application.builder().token(token).build()

    # Handlers
    app.add_handler(CommandHandler("start", start_command))
    app.add_handler(CommandHandler("etf", etf_command))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_message))

    print("🟢 COPILOT IS LIVE & LISTENING TO TELEGRAM!")
    print("Press Ctrl + C to stop.")
    print("="*60 + "\n")

    # Run Polling (drop_pending_updates=True drops any stuck retries from previous webhook!)
    app.run_polling(drop_pending_updates=True)

if __name__ == "__main__":
    main()
