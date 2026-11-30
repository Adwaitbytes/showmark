import { createRequire } from "node:module";
const require = createRequire("/Users/adwaitkeshari/Desktop/qie/apps/web/package.json");
export const { chromium } = require("@playwright/test");
