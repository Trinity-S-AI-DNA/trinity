import{a$ as e}from"./QueenComb-COs5KV3f.js";import"./index-C9tU9QlC.js";import"./react--6nd5XBq.js";import"./motion-CvAcPNoJ.js";import"./router-BI-hyZH_.js";const r="passPixelShader",o=`varying vec2 vUV;uniform sampler2D textureSampler;
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void) 
{gl_FragColor=texture2D(textureSampler,vUV);}`;e.ShadersStore[r]||(e.ShadersStore[r]=o);const S={name:r,shader:o};export{S as passPixelShader};
