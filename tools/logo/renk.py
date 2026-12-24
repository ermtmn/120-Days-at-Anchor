import asyncio,base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(); await pg.goto('http://localhost:8766/ic/fin.html'); await pg.wait_for_function('window.ok',timeout=60000); print(await pg.evaluate('window.er||""'))
        for k,v in (await pg.evaluate('window.R_||{}')).items(): open(f'/tmp/ic/F_{k}.png','wb').write(base64.b64decode(v.split(',')[1]))
        await b.close()
asyncio.run(main())
