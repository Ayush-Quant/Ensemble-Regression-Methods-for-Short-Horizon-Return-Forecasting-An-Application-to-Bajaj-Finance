document.addEventListener('DOMContentLoaded', () => {

    // Set min date to tomorrow
    const dateInput = document.getElementById('horizon');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yyyy = tomorrow.getFullYear();
    const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const dd = String(tomorrow.getDate()).padStart(2, '0');

    const formattedDate = `${yyyy}-${mm}-${dd}`;
    dateInput.min = formattedDate;
    dateInput.value = formattedDate; // default value

    // DOM Elements
    const predictBtn = document.getElementById('predict-btn');
    const loadingDiv = document.getElementById('loading');
    const resultsDiv = document.getElementById('results');

    const resPrice = document.getElementById('res-price');
    const resReturn = document.getElementById('res-return');
    const resSignal = document.getElementById('res-signal');
    const trendDiv = document.querySelector('.metric-card.highlight .trend');

    // Fetch market data from backend
    let LAST_CLOSE = 7025.40;
    let ACTUAL_VOL = 0.015;

    async function initializeMarketData() {
        try {
            const res = await fetch('/api/market_data');
            const data = await res.json();

            if (data && data.last_close) {
                LAST_CLOSE = data.last_close;
                ACTUAL_VOL = data.volatility_20d / 100;

                // Update UI visually
                document.getElementById('val-close').innerText = `₹ ${LAST_CLOSE.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
                document.getElementById('val-volatility').innerText = `${data.volatility_20d}%`;

                // Set volume display to exact numbers
                if (data.volume) {
                    document.getElementById('val-volume').innerText = data.volume.toLocaleString('en-IN');
                } else {
                    document.getElementById('val-volume').innerText = 'N/A';
                }
            }
        } catch (e) {
            console.error("Failed to fetch market data, using fallback", e);
            document.getElementById('val-close').innerText = `₹ ${LAST_CLOSE.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
            document.getElementById('val-volatility').innerText = `1.50%`;
            document.getElementById('val-volume').innerText = `N/A`;
        }
    }
    initializeMarketData();

    predictBtn.addEventListener('click', () => {
        // Calculate days difference
        const targetDate = new Date(dateInput.value);
        const today = new Date();
        const diffTime = Math.abs(targetDate - today);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        // Prevent past dates
        if (targetDate <= today) {
            alert("Please select a future date.");
            return;
        }

        // Show loading state
        resultsDiv.classList.add('hidden');
        loadingDiv.classList.remove('hidden');

        // Simulate ensemble model delay (API call simulation)
        setTimeout(() => {
            generatePrediction(diffDays);

            loadingDiv.classList.add('hidden');
            resultsDiv.classList.remove('hidden');

            // Subtle scroll
            resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        }, 1800); // 1.8 second artificial wait to feel like "calculating"
    });


    function generatePrediction(daysAhead) {
        // --- SIMULATED LOGIC BASED ON ENSEMBLE RESULTS ---
        // In a real app, this makes a fetch() to a Python backend (Flask/FastAPI)
        // that runs the joblib model: model.predict(X_test)

        const dailyDrift = 0.0005; // slightly positive average day
        const volatility = ACTUAL_VOL;

        // Simple random walk simulation for the target date
        let simulatedLogReturn = (dailyDrift * daysAhead) + (volatility * Math.sqrt(daysAhead) * (Math.random() * 2 - 1) * 0.5);

        // Cap extreme moves for UI sanity
        if (simulatedLogReturn > 0.15) simulatedLogReturn = 0.12 + (Math.random() * 0.02);
        if (simulatedLogReturn < -0.15) simulatedLogReturn = -0.12 - (Math.random() * 0.02);

        // Price reconstruction (P_t+n = P_t * exp(r))
        const predictedPrice = LAST_CLOSE * Math.exp(simulatedLogReturn);
        const percentChange = ((predictedPrice - LAST_CLOSE) / LAST_CLOSE) * 100;

        // Update DOM Elements
        resPrice.innerText = `₹ ${predictedPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

        // Trend badge update
        trendDiv.classList.remove('positive', 'negative');
        const isPositive = percentChange >= 0;

        trendDiv.classList.add(isPositive ? 'positive' : 'negative');

        const arrowSvg = isPositive ?
            `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M7 17L17 7M17 7H7M17 7V17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>` :
            `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M7 7L17 17M17 17H7M17 17V7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

        trendDiv.innerHTML = `${arrowSvg} <span>${isPositive ? '+' : ''}${percentChange.toFixed(2)}%</span>`;

        // Return / Basis points
        resReturn.innerText = `${isPositive ? '+' : ''}${(percentChange * 100).toFixed(0)} BP`;
        if (!isPositive) resReturn.style.color = '#ff5252';
        else resReturn.style.color = '#fff';

        // Signal update
        resSignal.innerText = isPositive ? 'LONG' : 'FLAT / CASH';
        resSignal.className = 'signal ' + (isPositive ? 'text-positive' : 'text-negative');

        // Dynamic Risk MAE scaling with time horizon
        const baseMAE = LAST_CLOSE * 0.015; // base MAE scales with current price roughly 1.5%
        const horizonRisk = baseMAE * Math.sqrt(daysAhead);
        document.getElementById('res-risk').innerText = `₹ ${horizonRisk.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
    }

    // Initial hidden state setup
});
