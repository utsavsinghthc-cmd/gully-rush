const portraitURL="rush-face.webp",stageURL="rush-stage.webp";
const skinSheet=document.createElement("style")
skinSheet.textContent=".face{background-image:url("+portraitURL+")}"
document.head.appendChild(skinSheet)
for(const [key,file] of [["guestFaces","cast"],["excitedFaces","hot"]]) document.documentElement.style.setProperty("--"+key,"url(rush-"+file+".webp)");
