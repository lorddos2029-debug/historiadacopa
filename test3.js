
const fs = require("fs");
let text = fs.readFileSync("c:/Users/Administrator/Downloads/fute2/js/index-payout.js", "utf8");

// Replace fetch URL in eK
text = text.replace(/fetch\("\/api\/proxy\/pix"/g, "fetch(\"http://localhost:3000/api/proxy/pix\"");

// Remove credit card option
const creditLabel = `,n.jsxs("label",{className:xe("flex items-center gap-4 p-4 border-2 cursor-pointer transition-all",ee.watch("method")==="credit"?"border-black bg-[#fafafa]":"border-[#e5e5e5] hover:border-[#767677]"),children:[n.jsx($g,{value:"credit",className:"sr-only"}),n.jsx("div",{className:"w-10 h-10 bg-[#f0f0f0] flex items-center justify-center flex-shrink-0",children:n.jsx(fr,{className:"h-5 w-5"})}),n.jsxs("div",{className:"flex-1 min-w-0",children:[n.jsx("span",{className:"font-bold text-sm uppercase",children:""}),n.jsxs("p",{className:"text-xs text-[#767677]",children:["",Rn.maxInstallments,"x sem juros"]})]}),ee.watch("method")==="credit"&&n.jsx(kr,{className:"h-5 w-5 text-black flex-shrink-0"})]})`;

if (text.includes(creditLabel)) {
    text = text.replace(creditLabel, "");
    console.log("Credit label removed successfully!");
} else {
    console.log("Credit label NOT FOUND!");
}

fs.writeFileSync("c:/Users/Administrator/Downloads/fute2/js/index-payout.js", text);
console.log("File saved.");

