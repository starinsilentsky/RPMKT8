import { test, expect } from '@playwright/test';
import cardWrapper from '../src/cardWrapper';
import { products } from '../__fixtures__/responsets';

let cart = [];

test.beforeEach(async ({ page }) => {
  // Мокаем GET /products
  await page.route('**/products', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(products),
    });
  });

  // Мокаем GET /cart
  await page.route('**/cart', (route, request) => {
    if (request.method() === 'GET') {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(cart),
      });
    } else if (request.method() === 'POST') {
      const postData = request.postDataJSON();
      const item = products.find((p) => +p.id === +postData.id);
      const existing = cart.find((p) => +p.id === +postData.id);
      if (existing) {
        existing.count += 1;
        existing.totalPrice += parseFloat((item.price * (1 - item.discount / 100)).toFixed(2));
      } else {
        cart.push({
          ...item,
          count: 1,
          totalPrice: parseFloat((item.price * (1 - item.discount / 100)).toFixed(2)),
        });
      }

      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify('ok'),
      });
    }
  });

  // Мокаем POST /reset
  await page.route('**/reset', (route) => {
    cart = [];
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify('ok'),
    });
  });

  await page.goto('http://localhost:8080');
});

test('step1', async () => {
  const card = cardWrapper({
    id: 1,
    name: 'Смартфон Xiaomi Redmi Note 12',
    description: '6.67-дюймовый AMOLED дисплей, 128 ГБ памяти, 8 ГБ ОЗУ',
    stock: 25,
    price: 19999,
    discount: 10,
  });
  await expect(card).toMatch('<span class="badge bg-danger position-absolute mt-2 ms-2">-10%</span>');
  await expect(card).toMatch('<h5 class="card-title">Смартфон Xiaomi Redmi Note 12</h5>');
  await expect(card).toMatch(
    '<p class="card-text text-muted small">6.67-дюймовый AMOLED дисплей, 128 ГБ памяти, 8 ГБ ОЗУ</p>',
  );
  await expect(card).toMatch('<span class="fs-5 fw-bold">17999.10 ₽</span>');
});

test('step2', async ({ page }) => {
  await page.goto('http://localhost:8080');
  const cards = await page.locator('.card');
  const buttonsDisabled = cards.locator('button:disabled');
  await expect(cards).toHaveCount(15);
  await expect(buttonsDisabled).toHaveCount(3);
});

// test("step3", async ({ page }) => {
//     const resetBtn = page.locator(".resetBtn").first();
//     await resetBtn.click();

//     const cardCounter = page.locator("#cartCounter");
//     const cardTotalPrice = page.locator("#cartTotalPrice");

//     await expect(cardCounter).toHaveText("0");
//     await expect(cardTotalPrice).toHaveText("0.00 ₽");

//     const card1 = page.locator(".card").first();
//     await card1.locator("button").click();
//     await expect(cardCounter).toHaveText("1");

//     const card3 = page.locator(".card").nth(3);
//     await card3.locator("button").click();
//     await expect(cardCounter).toHaveText("2");

//     await resetBtn.click();
//     await expect(cardCounter).toHaveText("0");
// });
test('step3', async ({ page }) => {
  const resetBtn = page.locator('.resetBtn').first();
  await resetBtn.click();

  const cardCounter = page.locator('#cartCounter');
  const cardTotalPrice = page.locator('#cartTotalPrice');

  await expect(cardCounter).toHaveText('0');
  await expect(cardTotalPrice).toHaveText('0.00 ₽');

  const card1 = page.locator('.card').first();
  const price1Text = await card1.locator('.fs-5.fw-bold').textContent();
  const price1 = parseFloat(price1Text.replace(/[^\d.,]/g, '').replace(',', '.'));

  await card1.locator('button').click();
  await expect(cardCounter).toHaveText('1');
  await expect(cardTotalPrice).toHaveText(`${price1.toFixed(2)} ₽`);

  const card3 = page.locator('.card').nth(3);
  const price3Text = await card3.locator('.fs-5.fw-bold').textContent();
  const price3 = parseFloat(price3Text.replace(/[^\d.,]/g, '').replace(',', '.'));

  await card3.locator('button').click();
  await expect(cardCounter).toHaveText('2');
  const totalPrice = (price1 + price3).toFixed(2);
  await expect(cardTotalPrice).toHaveText(`${totalPrice} ₽`);

  await resetBtn.click();
  await expect(cardCounter).toHaveText('0');
  await expect(cardTotalPrice).toHaveText('0.00 ₽');
});

// test("step4", async ({ page }) => {
//     const resetBtn1 = page.locator(".resetBtn").first();
//     const resetBtn2 = page.locator(".resetBtn").last();
//     await resetBtn1.click();

//     const cardCounter = page.locator("#cartCounter");
//     const cardTotalPrice = page.locator("#cartTotalPrice");

//     await expect(cardCounter).toHaveText("0");
//     await expect(cardTotalPrice).toHaveText("0.00 ₽");

//     const card1 = page.locator(".card").first();
//     await card1.locator("button").click();
//     const card3 = page.locator(".card").nth(2);
//     await card3.locator("button").click();
//     await card3.locator("button").click();

//     await expect(cardCounter).toHaveText("3");

//     const cartButton = page.locator("#cartButton");
//     await cartButton.click();

//     const modal = page.locator(".modal");
//     const heading = await modal.getByText("Ваша корзина");
//     await expect(heading).toBeVisible();

//     const price = await modal.getByText("71240.50");
//     await expect(price).toBeVisible();

//     await resetBtn2.click();
//     const closeCartBtn = await page.locator("#cartButtonClose");
//     await closeCartBtn.click();
//     await expect(cardCounter).toHaveText("0");
// });
test('step4', async ({ page }) => {
  const resetBtn1 = page.locator('.resetBtn').first();
  const resetBtn2 = page.locator('.resetBtn').last();
  await resetBtn1.click();

  const cardCounter = page.locator('#cartCounter');
  const cardTotalPrice = page.locator('#cartTotalPrice');

  await expect(cardCounter).toHaveText('0');
  await expect(cardTotalPrice).toHaveText('0.00 ₽');

  const card1 = page.locator('.card').first();
  const card3 = page.locator('.card').nth(2);

  const price1Text = await card1.locator('.fs-5.fw-bold').textContent();
  const price2Text = await card3.locator('.fs-5.fw-bold').textContent();

  const price1 = parseFloat(price1Text.replace(/[^\d.,]/g, '').replace(',', '.'));
  const price2 = parseFloat(price2Text.replace(/[^\d.,]/g, '').replace(',', '.'));

  await card1.locator('button').click();
  await card3.locator('button').click();
  await card3.locator('button').click();

  const expectedQty1 = 1;
  const expectedQty2 = 2;
  const expectedSum1 = price1 * expectedQty1;
  const expectedSum2 = price2 * expectedQty2;
  const expectedTotal = expectedSum1 + expectedSum2;

  await expect(cardCounter).toHaveText('3');

  const cartButton = page.locator('#cartButton');
  await cartButton.click();

  const modal = page.locator('.modal');
  await expect(modal).toBeVisible();

  const cartRows = modal.locator('#cartItemsList tr');
  await expect(cartRows).toHaveCount(2);

  const row1 = cartRows.nth(0);
  await expect(row1.locator('td').nth(1)).toHaveText(`${expectedSum1.toFixed(2)} ₽`);
  await expect(row1.locator('td').nth(2)).toHaveText(expectedQty1.toString());

  const row2 = cartRows.nth(1);
  await expect(row2.locator('td').nth(1)).toHaveText(`${expectedSum2.toFixed(2)} ₽`);
  await expect(row2.locator('td').nth(2)).toHaveText(expectedQty2.toString());

  await expect(cardCounter).toHaveText('3');
  await expect(cardTotalPrice).toHaveText(`${expectedTotal.toFixed(2)} ₽`);

  await resetBtn2.click();
  const closeCartBtn = page.locator('#cartButtonClose');
  await closeCartBtn.click();
  await expect(cardCounter).toHaveText('0');
  await expect(cardTotalPrice).toHaveText('0.00 ₽');
});
