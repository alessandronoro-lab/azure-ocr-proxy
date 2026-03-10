export default async function handler(req, res) {
    // Log per debug
    console.log('📥 Richiesta ricevuta:', req.method);
    
    // Imposta CORS per il tuo frontend
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Ocp-Apim-Subscription-Key');
    res.setHeader('Access-Control-Expose-Headers', 'operation-location');
    // Deploy test 10.03.2026
    // Gestione preflight CORS
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }
    
    // Accetta solo POST
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    
    try {
        // Ottieni la chiave Azure dalla variabile d'ambiente
        const apiKey = process.env.AZURE_OCR_KEY;
        if (!apiKey) {
            throw new Error('AZURE_OCR_KEY non configurata');
        }
        
        // Endpoint Azure OCR
        const azureUrl = 'https://smartbilling-ocr.cognitiveservices.azure.com/documentintelligence/documentModels/prebuilt-receipt:analyze?api-version=2024-02-29-preview';
        
        console.log('📤 Invio richiesta ad Azure...');
        
        // Inoltra la richiesta ad Azure
        const response = await fetch(azureUrl, {
            method: 'POST',
            headers: {
                'Ocp-Apim-Subscription-Key': apiKey,
                'Content-Type': req.headers['content-type'] || 'application/octet-stream'
            },
            body: req
        });
        
        console.log('📡 Risposta Azure:', response.status);
        
        // Copia gli header importanti
        const operationLocation = response.headers.get('operation-location');
        if (operationLocation) {
            res.setHeader('operation-location', operationLocation);
        }
        
        // Leggi il body della risposta
        const responseText = await response.text();
        
        // Invia la risposta al frontend
        res.status(response.status).send(responseText);
        
    } catch (error) {
        console.error('❌ Errore:', error);
        res.status(500).json({ 
            error: 'Errore del proxy',
            details: error.message 
        });
    }
}
