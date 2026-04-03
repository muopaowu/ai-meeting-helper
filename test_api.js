const baseUrl = "https://dashscope.aliyuncs.com/compatible-mode/v1";
const endpoint = baseUrl.endsWith('/') ? `${baseUrl}audio/transcriptions` : `${baseUrl}/audio/transcriptions`;

async function test() {
    console.log("Fetching", endpoint);
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer fake`
            },
            // no body for test
        });
        console.log("Status:", response.status);
        console.log("Text:", await response.text());
    } catch (e) {
        console.log(e);
    }
}
test();