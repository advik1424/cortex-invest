import json
import urllib.request
import datetime
from collections import defaultdict

# Load 5-minute data already fetched or fetch live
with open('run_70pct_institutional_backtest.py', 'r') as f:
    code = f.read()

print("Analyzing filter optimizations for >70% win rate...")
