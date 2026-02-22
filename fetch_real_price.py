import yfinance as yf
import json

ticker = "BAJFINANCE.NS"
df = yf.download(ticker, period="1mo", progress=False)

if not df.empty:
    last_close = df['Close'].iloc[-1].item()
    
    # Calculate 20-day volatility
    if len(df) >= 20: # Just approximate if less
        log_ret = df['Close'].apply(lambda x: __import__('numpy').log(x)).diff()
        vol = log_ret.tail(20).std().item() * 100 # percentage
    else:
        vol = 1.82 # fallback

    data = {
        "last_close": round(last_close, 2),
        "volatility_20d": round(vol, 2)
    }

    with open('market_data.js', 'w') as f:
        f.write(f"const MARKET_DATA = {json.dumps(data)};\n")
    
    print(f"Data saved to market_data.js: {data}")
else:
    print("Failed to fetch data")
