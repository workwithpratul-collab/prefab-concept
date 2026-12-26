import { startPage } from "./ui/chrome.js";
import "./styles/home.css";
import { need } from "./ui/dom.js";
import { startArrive } from "./ui/arrive.js";
import { startGrow } from "./ui/grow.js";
import { startInside } from "./ui/inside.js";
import { startCrane } from "./ui/crane.js";
import { startBills } from "./ui/bill.js";

startPage();
startArrive(need("#arrive"));
startGrow(need("#grow"));
startInside(need("#inside"));
startCrane(need("#crane"));
startBills();
