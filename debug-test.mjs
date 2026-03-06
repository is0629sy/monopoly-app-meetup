import { chromium } from 'playwright';

(async () => {
    console.log("Starting debug E2E test with console capture...");
    const browser = await chromium.launch({ headless: true });

    try {
        const hostContext = await browser.newContext();
        const hostPage = await hostContext.newPage();

        hostPage.on('console', msg => console.log(`[HOST BROWSER] ${msg.type()}: ${msg.text()}`));

        await hostPage.goto('http://localhost:5173/board');
        await hostPage.waitForSelector('p:text-matches("^[A-Z0-9]{4}$")');
        const roomIdText = await hostPage.locator('p:text-matches("^[A-Z0-9]{4}$")').innerText();
        console.log(`Host Room ID: ${roomIdText}`);

        const playerContext = await browser.newContext();
        const playerPage = await playerContext.newPage();

        playerPage.on('console', msg => console.log(`[PLAYER BROWSER] ${msg.type()}: ${msg.text()}`));

        await playerPage.goto('http://localhost:5173/join');
        await playerPage.fill('input#roomId', roomIdText);
        await playerPage.click('button:has-text("P1")');
        await playerPage.click('button[type="submit"]');

        await playerPage.waitForURL(/\/player\/1/);
        await playerPage.waitForSelector('text=ホストがゲームを開始するのを待っています');
        console.log("Player waiting...");

        // Start game
        await hostPage.click('button:has-text("4人")');
        await hostPage.click('button:has-text("ゲーム開始")');

        console.log("Host clicked Start Game");

        // Wait to see if player screen changes
        const playerBoardAppears = await playerPage.waitForSelector('.board-container', { state: 'attached', timeout: 5000 })
            .then(() => true)
            .catch(() => false);

        if (playerBoardAppears) {
            console.log("Player screen transitioned successfully in Playwright.");
        } else {
            console.log("Player screen did NOT transition in Playwright!");
        }

    } finally {
        await browser.close();
    }
})();
