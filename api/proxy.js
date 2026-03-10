export default async function handler(req, res) {
    console.log('📥 Richiesta ricevuta:', req.method);
    
    // Imposta CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Ocp-Apim-Subscription-Key');
    res.setHeader('Access-Control-Expose-Headers', 'operation-location');
    
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }
    
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    
    try {
        const apiKey = process.env.AZURE_OCR_KEY;
        if (!apiKey) throw new Error('AZURE_OCR_KEY non configurata');
        
        const azureUrl = 'https://smartbilling-ocr.cognitiveservices.azure.com/documentintelligence/documentModels/prebuilt-receipt:analyze?api-version=2024-02-29-preview';
        
        console.log('📤 Invio richiesta ad Azure...');
        
        // 🔥 CORREZIONE CRUCIALE: Leggi i dati come buffer
        const chunks = [];
        for await (const chunk of req) {
            chunks.push(chunk);
        }
        const buffer = Buffer.concat(chunks);
        
        // 🔥 Inoltra con il buffer e l'header corretto
        const response = await fetch(azureUrl, {
            method: 'POST',
            headers: {
                'Ocp-Apim-Subscription-Key': apiKey,
                'Content-Type': req.headers['content-type']
            },
            body: buffer,
            duplex: 'half'  // 🔥 AGGIUNGIAMO ANCHE QUESTO
        });
        
        console.log('📡 Risposta Azure:', response.status);
        
        const operationLocation = response.headers.get('operation-location');
        if (operationLocation) {
            res.setHeader('operation-location', operationLocation);
        }
        
        const responseText = await response.text();
        res.status(response.status).send(responseText);
        
    } catch (error) {
        console.error('❌ Errore proxy:', error);
        res.status(500).json({ 
            error: 'Errore del proxy',
            details: error.message 
        });
    }
}
