document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('payForm');
  const responseDiv = document.getElementById('response');
  
  // Modals
  const hackerModal = document.getElementById('hacker-modal');
  const secureModal = document.getElementById('secure-modal');
  
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const data = {};
    formData.forEach((value, key) => {
      data[key] = value;
    });

    if (hackerModal) {
      // INSECURE FLOW - MITM Attack Simulation
      hackerModal.classList.remove('hidden');
      hackerModal.style.display = 'flex'; // Ensure it's visible
      
      const originalPayloadEl = document.getElementById('original-payload');
      const tamperedPayloadEl = document.getElementById('tampered-payload');
      const hackerActionDiv = document.getElementById('hacker-action-div');
      const forwardBtn = document.getElementById('forward-btn');
      
      // Show plaintext data
      originalPayloadEl.textContent = JSON.stringify(data, null, 2);
      
      // Simulate delay for attacker changing the data
      setTimeout(() => {
        hackerActionDiv.classList.remove('hidden');
        hackerActionDiv.style.display = 'block';
        const tamperedData = { ...data, amount: "10000", target: "Hacker's Bank Account" };
        tamperedPayloadEl.textContent = JSON.stringify(tamperedData, null, 2);
        forwardBtn.classList.remove('hidden');
        forwardBtn.style.display = 'block';
        
        forwardBtn.onclick = async () => {
          hackerModal.classList.add('hidden');
          hackerModal.style.display = 'none';
          
          try {
            const response = await fetch('/pay', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(tamperedData)
            });
            const result = await response.json();
            showResponse(tamperedData, 'success (tampered)');
          } catch (e) {
            alert('Could not connect to backend server. Make sure server.js is running!');
          }
        };
      }, 1500);
    } else if (secureModal) {
      // SECURE FLOW - HTTPS Simulation
      secureModal.classList.remove('hidden');
      secureModal.style.display = 'flex';
      
      const encryptedPayloadEl = document.getElementById('encrypted-payload');
      const secureActionDiv = document.getElementById('secure-action-div');
      const secureForwardBtn = document.getElementById('secure-forward-btn');
      
      // Create a simulated encrypted payload (Base64)
      const fakeEncrypted = btoa(JSON.stringify(data));
      encryptedPayloadEl.textContent = "{\n  \"encrypted_payload\": \"" + fakeEncrypted + "\"\n}";
      
      setTimeout(() => {
        secureActionDiv.classList.remove('hidden');
        secureActionDiv.style.display = 'block';
        secureForwardBtn.classList.remove('hidden');
        secureForwardBtn.style.display = 'block';
        
        secureForwardBtn.onclick = async () => {
          secureModal.classList.add('hidden');
          secureModal.style.display = 'none';
          
          try {
            const response = await fetch('/pay', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ encrypted_payload: fakeEncrypted })
            });
            const result = await response.json();
            showResponse(data, 'success (secure)');
          } catch (e) {
            alert('Could not connect to backend server. Make sure server.js is running!');
          }
        };
      }, 1500);
    }
  });

  function showResponse(receivedData, status) {
    responseDiv.style.display = 'block';
    
    if (status.includes('tampered')) {
      responseDiv.style.borderLeftColor = '#ff3333';
      responseDiv.style.background = 'rgba(255,0,0,0.1)';
      responseDiv.innerHTML = `<strong>Payment Processed!</strong><br/>
        Status: ${status}<br/>
        Amount Received by Server: ₹${receivedData.amount}<br/>
        Target: ${receivedData.target || 'Original Merchant'}`;
    } else {
      responseDiv.style.borderLeftColor = '#00cc66';
      responseDiv.style.background = 'rgba(0,255,0,0.1)';
      responseDiv.innerHTML = `<strong>Payment Processed!</strong><br/>
        Status: ${status}<br/>
        Amount Received by Server: ₹${receivedData.amount}<br/>
        Target: Original Merchant`;
    }
  }
});
