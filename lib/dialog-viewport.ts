/** CSS-pixel correction for a focused field inside a scrolling panel, including a virtual keyboard. */
export function focusedFieldScroll(top:number,bottom:number,fieldTop:number,fieldBottom:number){
 if(![top,bottom,fieldTop,fieldBottom].every(Number.isFinite)||bottom<=top||fieldBottom<=fieldTop)return 0;
 const padding=Math.min(8,(bottom-top)/4),start=top+padding,end=bottom-padding;
 if(fieldTop<start||fieldBottom-fieldTop>end-start)return fieldTop-start;
 return fieldBottom>end?fieldBottom-end:0;
}
