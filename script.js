document.addEventListener('DOMContentLoaded', () => {
    const btnTestBackend = document.getElementById('btn-test-backend');
    const btnTestTarget = document.getElementById('btn-test-target');
    const responseOutput = document.getElementById('response-output');

    // Helper to update the response panel with activation effect
    function updateResponse(message) {
        responseOutput.textContent = message;
        responseOutput.classList.add('active');
    }

    // Event listener for Test Backend button
    btnTestBackend.addEventListener('click', () => {
        updateResponse('Backend test not implemented yet.');
    });

    // Event listener for Test Target button
    btnTestTarget.addEventListener('click', () => {
        updateResponse('Target machine test not implemented yet.');
    });
});
