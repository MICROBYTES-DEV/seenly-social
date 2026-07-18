const jsdom = require('jsdom');
const { JSDOM } = jsdom;
const fs = require('fs');

async function test() {
  const html = await fetch('http://localhost:3000').then(r => r.text());
  const dom = new JSDOM(html, { runScripts: "dangerously", resources: "usable", url: "http://localhost:3000" });
  
  dom.window.addEventListener("error", (event) => {
    console.error("JSDOM Error:", event.error);
  });
  
  dom.window.console.error = (...args) => {
    console.log("JSDOM Console Error:", ...args);
  };
  
  setTimeout(() => {
    console.log("Finished running JSDOM.");
    process.exit(0);
  }, 5000);
}

test();
