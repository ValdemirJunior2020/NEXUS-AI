import {describe,it,expect} from "vitest";
import {newsItems,readableText} from "../src/server/public-web";
describe("public web parsing",()=>{
 it("extracts RSS headline, publisher, date and link",()=>{const items=newsItems('<rss><channel><item><title>News &amp; updates</title><source>Publisher</source><pubDate>Thu, 03 Dec 2026 12:00:00 GMT</pubDate><link>https://news.google.com/rss/articles/abc</link></item></channel></rss>');expect(items).toHaveLength(1);expect(items[0].title).toBe("News & updates");expect(items[0].publisher).toBe("Publisher");});
 it("does not accept arbitrary feed links",()=>expect(newsItems("<item><title>Test</title><link>https://localhost/</link></item>")).toEqual([]));
 it("strips scripts from HTML",()=>expect(readableText("<script>bad()</script><h1>Headline</h1>")).toBe("Headline"));
});
