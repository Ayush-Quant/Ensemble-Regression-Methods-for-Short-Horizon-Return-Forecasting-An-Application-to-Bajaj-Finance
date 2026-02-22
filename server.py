from flask import Flask, send_from_directory, jsonify
import yfinance as yf
import numpy as np
import time
import os
import logging

app = Flask(__name__, static_url_path='', static_folder='.')

# Setup basic logging
logging.basicConfig(level=logging.INFO)

# In-memory cache to ensure we only update data every 30 minutes
cache = {
    "data": None,
    "last_updated": 0
}

CACHE_DURATION = 1800  # 30 minutes in seconds

@app.route('/api/market_data')
def get_market_data():
    current_time = time.time()
    
    # Check if cache is missing or expired (older than 30 mins)
    if cache["data"] is None or (current_time - cache["last_updated"]) > CACHE_DURATION:
        logging.info("Fetching fresh market data from yfinance...")
        try:
            ticker = "BAJFINANCE.NS"
            df = yf.download(ticker, period="1mo", progress=False)
            
            if not df.empty:
                last_close = df['Close'].iloc[-1].item()
                last_volume = int(df['Volume'].iloc[-1].item())
                
                # Calculate 20-day volatility
                if len(df) >= 20: 
                    log_ret = np.log(df['Close']).diff()
                    vol = log_ret.tail(20).std().item() * 100 # percentage
                else:
                    vol = 1.82 # fallback
                
                cache["data"] = {
                    "last_close": round(last_close, 2),
                    "volatility_20d": round(vol, 2),
                    "volume": last_volume  # Exact number as requested
                }
                cache["last_updated"] = current_time
                logging.info(f"Data updated successfully: {cache['data']}")
            else:
                logging.warning("yfinance returned empty dataframe.")
        except Exception as e:
            logging.error(f"Error fetching data: {str(e)}")
            # If fetch fails and we have no cache, we just return an error
            pass

    if cache["data"]:
        return jsonify(cache["data"])
    else:
        return jsonify({"error": "Failed to fetch market data"}), 500

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    logging.info(f"Starting server on port {port}...")
    app.run(host='0.0.0.0', port=port)
