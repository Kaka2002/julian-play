const { test, expect } = require('@playwright/test');

test('dashboard mantém bônus programado visível e exclui do contador de avisos', async ({ page }) => {
    await page.goto('/login');
    const pergunta = await page.locator('label', { hasText: 'Confirmação humana' }).innerText();
    const numeros = pergunta.match(/\d+/g).map(Number);
    const resposta = /[−-]/.test(pergunta) ? numeros[0] - numeros[1] : numeros[0] + numeros[1];
    await page.getByLabel('Usuário').fill('e2e-admin');
    await page.getByLabel('Senha', { exact: true }).fill('Senha-E2E-Segura-2026');
    await page.getByLabel(/Confirmação humana/).fill(String(resposta));
    await page.getByRole('button', { name: 'Acessar painel' }).click();
    await page.goto('/clientes');
    const card = page.locator('.client-row').filter({ hasText: 'Vencimento E2E 1' });
    await expect(card).toContainText('Receberá bônus na próxima renovação');
    await expect(card).toContainText('2 mês(es) de bônus disponíveis');
    await expect(card.locator('form[action$="/enviar-aviso-vencimento"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Disparar Avisos/ })).toHaveText(/Disparar Avisos \(5\)/);
    await card.getByRole('link', { name: /Ver cadastro/ }).click();
    await expect(page.getByText('Renovação por benefício (Bônus programado)', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Forma de pagamento', exact: true })).toHaveValue('Benefício / Bônus (sem cobrança)');
});
