import React from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

export type MouthVariant =
  | 'mouth-smile'
  | 'mouth-open'
  | 'mouth-sad'
  | 'mouth-neutral'
  | 'mouth-smirk'
  | 'mouth-o'
  | 'mouth-sleep';

export type EyeVariant = 'open' | 'closed-happy' | 'closed-relaxed';
export type HandVariant = 'fist' | 'open' | 'point';

export const VIEWBOX = '-60 0 540 740';

export const MascotSvgDefs = React.memo(function MascotSvgDefs() {
  return (
  <Defs>
    <LinearGradient id="gCapeLining" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#077B94"/>
      <Stop offset="0.38" stopColor="#00B8D4"/>
      <Stop offset="1" stopColor="#00F2FE"/>
    </LinearGradient>
    <LinearGradient id="gCapeFold" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#065E73"/>
      <Stop offset="1" stopColor="#00C4D8"/>
    </LinearGradient>
    <LinearGradient id="gCapeOuter" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#2E3642"/>
      <Stop offset="1" stopColor="#1B2028"/>
    </LinearGradient>
    <LinearGradient id="gIris" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#0B0E14"/>
      <Stop offset="0.55" stopColor="#1B222C"/>
      <Stop offset="1" stopColor="#3E4959"/>
    </LinearGradient>
    <LinearGradient id="gChest" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#475263"/>
      <Stop offset="1" stopColor="#282F3A"/>
    </LinearGradient>
    <LinearGradient id="gArmor" x1="0" y1="0" x2="1" y2="1">
      <Stop offset="0" stopColor="#556173"/>
      <Stop offset="0.55" stopColor="#38404D"/>
      <Stop offset="1" stopColor="#252B35"/>
    </LinearGradient>
    <LinearGradient id="gBoot" x1="0" y1="0" x2="1" y2="0">
      <Stop offset="0" stopColor="#586477"/>
      <Stop offset="0.45" stopColor="#3B4351"/>
      <Stop offset="1" stopColor="#222730"/>
    </LinearGradient>
    
    <ClipPath id="cFace"><Path d="M 136 140 C 135 104 166 88 210 88 C 254 88 285 104 284 140 C 283 176 278 200 263 213 C 248 226 229 232 210 232 C 191 232 172 226 157 213 C 142 200 137 176 136 140 Z"/></ClipPath>
  </Defs>
  );
});

export const GroundShadowSvg = React.memo(function GroundShadowSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <Ellipse cx="210" cy="720" rx="136" ry="8" fill="#080B11" opacity="0.22" />
    </Svg>
  );
});

export const CapeLeftSvg = React.memo(function CapeLeftSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 122 252 C 102 330 74 422 48 524 C 38 564 34 596 36 618 C 42 630 56 640 68 646 L 67 604 C 82 595 104 597 126 607 C 156 620 184 627 213 627 L 213 252 Z" fill="url(#gCapeOuter)"/>
      <Path d="M 94 398 C 76 472 54 556 54 634 L 68 646 L 67 604 C 68 548 84 470 104 398 Z" fill="#151920" opacity="0.72"/>
      <Path d="M 122 252 C 102 330 74 422 48 524 C 38 564 34 596 36 618 C 42 630 56 640 68 646 L 67 604 C 82 595 104 597 126 607 C 156 620 184 627 213 627" fill="none" stroke="#080B11" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 132 272 C 114 348 92 434 72 534 C 67 560 65 584 66 604 C 82 595 104 597 126 607 C 156 620 184 627 213 627 L 213 272 Z" fill="url(#gCapeLining)"/>
      <Path d="M 126 300 C 112 384 96 486 92 598 L 126 607 C 128 498 138 394 146 300 Z" fill="url(#gCapeFold)" opacity="0.65"/>
      <Path d="M 132 272 C 114 348 92 434 72 534 C 67 560 65 584 66 604 C 82 595 104 597 126 607 C 156 620 184 627 213 627" fill="none" stroke="#080B11" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 76 490 C 70 535 67 572 68 598" fill="none" stroke="#B5FDFF" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" opacity="0.75"/>
    </Svg>
  );
});

export const CapeRightSvg = React.memo(function CapeRightSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 298 252 C 318 330 346 422 372 524 C 382 564 386 596 384 618 C 378 630 364 640 352 646 L 353 604 C 338 595 316 597 294 607 C 264 620 236 627 212.5 627 L 212.5 252 Z" fill="url(#gCapeOuter)"/>
      <Path d="M 326 398 C 344 472 366 556 366 634 L 352 646 L 353 604 C 352 548 336 470 316 398 Z" fill="#151920" opacity="0.72"/>
      <Path d="M 298 252 C 318 330 346 422 372 524 C 382 564 386 596 384 618 C 378 630 364 640 352 646 L 353 604 C 338 595 316 597 294 607 C 264 620 236 627 207 627" fill="none" stroke="#080B11" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 288 272 C 306 348 328 434 348 534 C 353 560 355 584 354 604 C 338 595 316 597 294 607 C 264 620 236 627 207 627 L 207 272 Z" fill="url(#gCapeLining)"/>
      <Path d="M 294 300 C 308 384 324 486 328 598 L 294 607 C 292 498 282 394 274 300 Z" fill="url(#gCapeFold)" opacity="0.65"/>
      <Path d="M 288 272 C 306 348 328 434 348 534 C 353 560 355 584 354 604 C 338 595 316 597 294 607 C 264 620 236 627 207 627" fill="none" stroke="#080B11" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 344 490 C 350 535 353 572 352 598" fill="none" stroke="#B5FDFF" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" opacity="0.75"/>
    </Svg>
  );
});

export const LegLeftSvg = React.memo(function LegLeftSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 138 412 L 213 412 L 213 460 C 201 460 192 476 182 508 C 173 536 164 558 158 576 L 116 576 C 120 522 128 466 138 412 Z" fill="#171C24" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 186 448 C 196 457 204 460 213 460" fill="none" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 141 414 L 160 414 C 151 446 143 474 138 500 L 121 512 C 125 478 132 444 141 414 Z" fill="url(#gArmor)" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 145 424 C 138 450 132 476 127 502" fill="none" stroke="#738296" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" opacity="0.65"/>
      <Path d="M 160 416 C 151 446 143 474 138 500 L 121 512" fill="none" stroke="#00F2FE" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 160 416 C 151 446 143 474 138 500 L 121 512" fill="none" stroke="#00F2FE" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 160 416 C 151 446 143 474 138 500 L 121 512" fill="none" stroke="#B5FDFF" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 128 514 L 148 514 L 158 529 L 155 554 L 138 566 L 121 554 L 119 529 Z" fill="#38404D" stroke="#080B11" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 130 519 L 146 519 L 151 531 L 149 550 L 138 559 L 127 550 L 125 531 Z" fill="#465161"/>
      <Path d="M 131 521 L 145 521" fill="none" stroke="#738296" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const LegRightSvg = React.memo(function LegRightSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 282 412 L 207 412 L 207 460 C 219 460 228 476 238 508 C 247 536 256 558 262 576 L 304 576 C 300 522 292 466 282 412 Z" fill="#171C24" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 234 448 C 224 457 216 460 207 460" fill="none" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 279 414 L 260 414 C 269 446 277 474 282 500 L 299 512 C 295 478 288 444 279 414 Z" fill="url(#gArmor)" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 275 424 C 282 450 288 476 293 502" fill="none" stroke="#738296" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" opacity="0.65"/>
      <Path d="M 260 416 C 269 446 277 474 282 500 L 299 512" fill="none" stroke="#00F2FE" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 260 416 C 269 446 277 474 282 500 L 299 512" fill="none" stroke="#00F2FE" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 260 416 C 269 446 277 474 282 500 L 299 512" fill="none" stroke="#B5FDFF" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 292 514 L 272 514 L 262 529 L 265 554 L 282 566 L 299 554 L 301 529 Z" fill="#38404D" stroke="#080B11" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 290 519 L 274 519 L 269 531 L 271 550 L 282 559 L 293 550 L 295 531 Z" fill="#465161"/>
      <Path d="M 289 521 L 275 521" fill="none" stroke="#738296" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const BootLeftSvg = React.memo(function BootLeftSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 101 664 L 143 668 L 146 707 C 122 719 88 722 68 714 C 65 703 73 690 88 682 Z" fill="#38404D" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 101 664 L 125 662 L 136 686 L 123 705 C 109 692 92 688 76 694 L 101 664 Z" fill="#4A5566" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 68 703 C 88 711 122 709 146 697 L 146 708 C 122 720 88 722 68 714 Z" fill="#0F131A" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 78 697 C 88 692 103 693 113 700" fill="none" stroke="#738296" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 111 556 L 136 576 L 161 562 C 158 600 150 638 143 674 L 101 668 C 104 632 107 594 111 556 Z" fill="url(#gBoot)" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 132 578 L 159 565 C 156 600 148 638 141 672 L 122 669 C 125 636 129 604 132 578 Z" fill="#272D37"/>
      <Path d="M 132 578 L 121 666" fill="none" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 117 578 L 109 660" fill="none" stroke="#738296" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" opacity="0.75"/>
      <Path d="M 112 558 L 117 573 L 136 579 L 160 564" fill="none" stroke="#00F2FE" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 112 558 L 117 573 L 136 579 L 160 564" fill="none" stroke="#00F2FE" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const BootRightSvg = React.memo(function BootRightSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 319 664 L 277 668 L 274 707 C 298 719 332 722 352 714 C 355 703 347 690 332 682 Z" fill="#38404D" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 319 664 L 295 662 L 284 686 L 297 705 C 311 692 328 688 344 694 L 319 664 Z" fill="#4A5566" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 352 703 C 332 711 298 709 274 697 L 274 708 C 298 720 332 722 352 714 Z" fill="#0F131A" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 342 697 C 332 692 317 693 307 700" fill="none" stroke="#738296" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 309 556 L 284 576 L 259 562 C 262 600 270 638 277 674 L 319 668 C 316 632 313 594 309 556 Z" fill="url(#gBoot)" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 288 578 L 261 565 C 264 600 272 638 279 672 L 298 669 C 295 636 291 604 288 578 Z" fill="#272D37"/>
      <Path d="M 288 578 L 299 666" fill="none" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 303 578 L 311 660" fill="none" stroke="#738296" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" opacity="0.75"/>
      <Path d="M 308 558 L 303 573 L 284 579 L 260 564" fill="none" stroke="#00F2FE" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 308 558 L 303 573 L 284 579 L 260 564" fill="none" stroke="#00F2FE" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const TorsoCoreSvg = React.memo(function TorsoCoreSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 128 252 C 134 234 156 226 178 226 L 184 252 Z" fill="#272D37" stroke="#080B11" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 292 252 C 286 234 264 226 242 226 L 236 252 Z" fill="#272D37" stroke="#080B11" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 142 233 L 152 250 M 156 229 L 166 250" fill="none" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 278 233 L 268 250 M 264 229 L 254 250" fill="none" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 174 220 L 246 220 L 250 256 L 170 256 Z" fill="#171C24" stroke="#080B11" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 194 222 L 226 222 L 222 256 L 198 256 Z" fill="#272D37" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 176 225 L 192 238 L 197 256" fill="none" stroke="#00F2FE" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 244 225 L 228 238 L 223 256" fill="none" stroke="#00F2FE" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 176 225 L 192 238 L 197 256" fill="none" stroke="#00F2FE" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 244 225 L 228 238 L 223 256" fill="none" stroke="#00F2FE" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 130 248 L 213 248 L 213 422 L 148 422 C 143 392 136 364 128 338 C 125 308 127 278 130 248 Z" fill="#171C24"/>
      <Path d="M 290 248 L 207 248 L 207 422 L 272 422 C 277 392 284 364 292 338 C 295 308 293 278 290 248 Z" fill="#171C24"/>
      <Path d="M 130 248" fill="none" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 290 248" fill="none" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 173 344 L 213 336 L 213 402 L 179 402 Z" fill="#38404D" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 247 344 L 207 336 L 207 402 L 241 402 Z" fill="#38404D" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 210 336 L 210 402" fill="none" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 130 308 C 158 322 184 330 213 330 L 213 340 L 173 346 L 152 332 L 129 336 Z" fill="#272D37" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 290 308 C 262 322 236 330 207 330 L 207 340 L 247 346 L 268 332 L 291 336 Z" fill="#272D37" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 131 252 C 154 244 182 246 213 254 L 213 330 C 188 332 162 324 131 308 C 129 290 129 270 131 252 Z" fill="url(#gChest)"/>
      <Path d="M 289 252 C 266 244 238 246 207 254 L 207 330 C 232 332 258 324 289 308 C 291 290 291 270 289 252 Z" fill="url(#gChest)"/>
      <Path d="M 135 255 C 158 248 184 249 210 256" fill="none" stroke="#738296" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 285 255 C 262 248 236 249 210 256" fill="none" stroke="#738296" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 131 252 C 154 244 182 246 213 254 L 213 330 C 188 332 162 324 131 308" fill="none" stroke="#080B11" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 289 252 C 266 244 238 246 207 254 L 207 330 C 232 332 258 324 289 308" fill="none" stroke="#080B11" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 152 334 L 170 349 L 177 398" fill="none" stroke="#00F2FE" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 268 334 L 250 349 L 243 398" fill="none" stroke="#00F2FE" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 152 334 L 170 349 L 177 398" fill="none" stroke="#00F2FE" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 268 334 L 250 349 L 243 398" fill="none" stroke="#00F2FE" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 152 334 L 170 349 L 177 398" fill="none" stroke="#B5FDFF" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 268 334 L 250 349 L 243 398" fill="none" stroke="#B5FDFF" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 182 266 L 238 266 L 254 285 L 210 326 L 166 285 Z" fill="#071924" stroke="#080B11" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 182 266 L 238 266 L 254 285 L 210 326 L 166 285 Z" fill="none" stroke="#00F2FE" strokeWidth="7.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.45"/>
      <Path d="M 186 272 L 234 272 L 246 285 L 210 319 L 174 285 Z" fill="#092230" stroke="#00F2FE" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 235 284 L 224 276 L 194 276 L 184 285 L 191 293 L 225 299 L 228 303 L 217 311 L 196 305 L 188 300" fill="none" stroke="#00F2FE" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" opacity="0.45"/>
      <Path d="M 235 284 L 224 276 L 194 276 L 184 285 L 191 293 L 225 299 L 228 303 L 217 311 L 196 305 L 188 300" fill="none" stroke="#00F2FE" strokeWidth="6.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 235 284 L 224 276 L 194 276 L 184 285 L 191 293 L 225 299 L 228 303 L 217 311 L 196 305 L 188 300" fill="none" stroke="#B5FDFF" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 142 390 L 192 400 L 190 418 L 145 408 Z" fill="#38404D" stroke="#080B11" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 278 390 L 228 400 L 230 418 L 275 408 Z" fill="#38404D" stroke="#080B11" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 146 393 L 188 401" fill="none" stroke="#738296" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 274 393 L 232 401" fill="none" stroke="#738296" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 164 395 L 159 412" fill="none" stroke="#00F2FE" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 256 395 L 261 412" fill="none" stroke="#00F2FE" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 193 396 L 227 396 L 235 409 L 226 424 L 194 424 L 185 409 Z" fill="#38404D" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 196 400 L 224 400 L 230 409 L 223 420 L 197 420 L 190 409 Z" fill="#465060"/>
      <Path d="M 197 401 L 223 401" fill="none" stroke="#738296" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const UpperArmLeftSvg = React.memo(function UpperArmLeftSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 94 282 C 74 304 58 326 48 348 C 44 358 48 368 60 372 L 98 358 C 110 338 122 320 134 302 Z" fill="#171C24" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 92 300 C 78 316 68 332 60 346" fill="none" stroke="#242B37" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 84 284 C 86 262 114 246 140 252 C 146 270 138 292 118 300 C 100 304 86 298 84 284 Z" fill="#272D37" stroke="#080B11" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 88 275 C 92 252 116 240 138 248 C 142 264 134 284 118 290 C 101 294 88 288 88 275 Z" fill="url(#gArmor)" stroke="#080B11" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 98 266 C 106 254 120 250 132 252" fill="none" stroke="#738296" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 92 283 C 104 291 120 289 132 278" fill="none" stroke="#525E70" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const ForearmLeftSvg = React.memo(function ForearmLeftSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 50 352 C 56 338 72 336 84 344 L 130 382 L 110 406 L 56 372 C 48 366 46 358 50 352 Z" fill="url(#gArmor)" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 58 364 L 110 398" fill="none" stroke="#272D37" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 54 356 C 61 343 72 342 82 349 L 120 386" fill="none" stroke="#00F2FE" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 54 356 C 61 343 72 342 82 349 L 120 386" fill="none" stroke="#00F2FE" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 54 356 C 61 343 72 342 82 349 L 120 386" fill="none" stroke="#B5FDFF" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const HandLeftSvg = React.memo(function HandLeftSvg({ variant }: { variant: HandVariant }) {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      {variant === 'fist' && (
        <G>
          <Path d="M 108 382 C 124 370 148 376 156 392 C 160 406 150 422 134 426 C 118 428 104 414 102 400 Z" fill="#272D37" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 114 392 L 136 382 C 144 393 138 410 126 418 L 106 404 Z" fill="#38404D" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 116 394 L 136 383 C 142 394 137 409 126 417" fill="none" stroke="#00F2FE" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
          <Path d="M 116 394 L 136 383 C 142 394 137 409 126 417" fill="none" stroke="#00F2FE" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}
      {variant === 'open' && (
        <G>
          <G transform="matrix(-0.6172 0.8495 -0.8495 -0.6172 122 398)">
          <Path d="M -13 -10 C -15 -24 -14 -30 -12 -34 L 12 -34 C 14 -30 15 -24 13 -10 Z" fill="#272D37" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -9.5 -28 L -9.5 -50" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -9.5 -28 L -9.5 -50" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -3.2 -28 L -3.2 -55" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -3.2 -28 L -3.2 -55" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 3.2 -28 L 3.2 -52" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 3.2 -28 L 3.2 -52" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 9.5 -28 L 9.5 -46" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 9.5 -28 L 9.5 -46" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -11 -14 L -23 -28" fill="none" stroke="#080B11" strokeWidth="8.8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -11 -14 L -23 -28" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -10 -29 L 10 -29 L 9 -20 L -9 -20 Z" fill="#38404D" stroke="#080B11" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -14 -2 L 14 -2 L 13 -11 L -13 -11 Z" fill="#38404D" stroke="#080B11" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -8 -6.5 L 8 -6.5" fill="none" stroke="#00F2FE" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
          </G>
        </G>
      )}
      {variant === 'point' && (
        <G>
          <G transform="matrix(-0.6172 0.8495 -0.8495 -0.6172 122 398)">
          <Path d="M -13 -10 C -15 -24 -14 -30 -12 -34 L 12 -34 C 14 -30 15 -24 13 -10 Z" fill="#272D37" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -6.5 -28 L -6.5 -58" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -6.5 -28 L -6.5 -58" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 0 -28 L 0 -35" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 0 -28 L 0 -35" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 6.5 -28 L 6.5 -34" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 6.5 -28 L 6.5 -34" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 12 -26 L 12 -32" fill="none" stroke="#080B11" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 12 -26 L 12 -32" fill="none" stroke="#272D37" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -12 -14 L -18 -25" fill="none" stroke="#080B11" strokeWidth="8.4" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -12 -14 L -18 -25" fill="none" stroke="#272D37" strokeWidth="5.4" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -10 -28 L 10 -28 L 9 -20 L -9 -20 Z" fill="#38404D" stroke="#080B11" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -14 -2 L 14 -2 L 13 -11 L -13 -11 Z" fill="#38404D" stroke="#080B11" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -8 -6.5 L 8 -6.5" fill="none" stroke="#00F2FE" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
          </G>
        </G>
      )}
    </Svg>
  );
});

export const UpperArmRightSvg = React.memo(function UpperArmRightSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 326 282 C 346 304 362 326 372 348 C 376 358 372 368 360 372 L 322 358 C 310 338 298 320 286 302 Z" fill="#171C24" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 328 300 C 342 316 352 332 360 346" fill="none" stroke="#242B37" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 336 284 C 334 262 306 246 280 252 C 274 270 282 292 302 300 C 320 304 334 298 336 284 Z" fill="#272D37" stroke="#080B11" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 332 275 C 328 252 304 240 282 248 C 278 264 286 284 302 290 C 319 294 332 288 332 275 Z" fill="url(#gArmor)" stroke="#080B11" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 322 266 C 314 254 300 250 288 252" fill="none" stroke="#738296" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 328 283 C 316 291 300 289 288 278" fill="none" stroke="#525E70" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const ForearmRightSvg = React.memo(function ForearmRightSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      <Path d="M 370 352 C 364 338 348 336 336 344 L 290 382 L 310 406 L 364 372 C 372 366 374 358 370 352 Z" fill="url(#gArmor)" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 362 364 L 310 398" fill="none" stroke="#272D37" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 366 356 C 359 343 348 342 338 349 L 300 386" fill="none" stroke="#00F2FE" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
      <Path d="M 366 356 C 359 343 348 342 338 349 L 300 386" fill="none" stroke="#00F2FE" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 366 356 C 359 343 348 342 338 349 L 300 386" fill="none" stroke="#B5FDFF" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const HandRightSvg = React.memo(function HandRightSvg({ variant }: { variant: HandVariant }) {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      {variant === 'fist' && (
        <G>
          <Path d="M 312 382 C 296 370 272 376 264 392 C 260 406 270 422 286 426 C 302 428 316 414 318 400 Z" fill="#272D37" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 306 392 L 284 382 C 276 393 282 410 294 418 L 314 404 Z" fill="#38404D" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 304 394 L 284 383 C 278 394 283 409 294 417" fill="none" stroke="#00F2FE" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity="0.5"/>
          <Path d="M 304 394 L 284 383 C 278 394 283 409 294 417" fill="none" stroke="#00F2FE" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}
      {variant === 'open' && (
        <G>
          <G transform="matrix(0.6172 0.8495 0.8495 -0.6172 298 398)">
          <Path d="M -13 -10 C -15 -24 -14 -30 -12 -34 L 12 -34 C 14 -30 15 -24 13 -10 Z" fill="#272D37" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -9.5 -28 L -9.5 -50" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -9.5 -28 L -9.5 -50" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -3.2 -28 L -3.2 -55" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -3.2 -28 L -3.2 -55" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 3.2 -28 L 3.2 -52" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 3.2 -28 L 3.2 -52" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 9.5 -28 L 9.5 -46" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 9.5 -28 L 9.5 -46" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -11 -14 L -23 -28" fill="none" stroke="#080B11" strokeWidth="8.8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -11 -14 L -23 -28" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -10 -29 L 10 -29 L 9 -20 L -9 -20 Z" fill="#38404D" stroke="#080B11" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -14 -2 L 14 -2 L 13 -11 L -13 -11 Z" fill="#38404D" stroke="#080B11" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -8 -6.5 L 8 -6.5" fill="none" stroke="#00F2FE" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
          </G>
        </G>
      )}
      {variant === 'point' && (
        <G>
          <G transform="matrix(0.6172 0.8495 0.8495 -0.6172 298 398)">
          <Path d="M -13 -10 C -15 -24 -14 -30 -12 -34 L 12 -34 C 14 -30 15 -24 13 -10 Z" fill="#272D37" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -6.5 -28 L -6.5 -58" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -6.5 -28 L -6.5 -58" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 0 -28 L 0 -35" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 0 -28 L 0 -35" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 6.5 -28 L 6.5 -34" fill="none" stroke="#080B11" strokeWidth="8.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 6.5 -28 L 6.5 -34" fill="none" stroke="#272D37" strokeWidth="5.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 12 -26 L 12 -32" fill="none" stroke="#080B11" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 12 -26 L 12 -32" fill="none" stroke="#272D37" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -12 -14 L -18 -25" fill="none" stroke="#080B11" strokeWidth="8.4" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -12 -14 L -18 -25" fill="none" stroke="#272D37" strokeWidth="5.4" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -10 -28 L 10 -28 L 9 -20 L -9 -20 Z" fill="#38404D" stroke="#080B11" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -14 -2 L 14 -2 L 13 -11 L -13 -11 Z" fill="#38404D" stroke="#080B11" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M -8 -6.5 L 8 -6.5" fill="none" stroke="#00F2FE" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
          </G>
        </G>
      )}
    </Svg>
  );
});

export const HeadFaceAndHairSvg = React.memo(function HeadFaceAndHairSvg({
  mouth,
  eyeVariant,
  gazeX = 0,
  gazeY = 0,
}: {
  mouth: MouthVariant;
  eyeVariant: EyeVariant;
  gazeX?: number;
  gazeY?: number;
}) {
  const hlX = gazeX * 0.55;
  const hlY = gazeY * 0.55;
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <MascotSvgDefs />
      {/* Ears, Face, Forehead/Jaw Cel Shading, Cheeks & Nose */}
      <Path d="M 138 149 C 121 144 110 155 112 171 C 115 184 128 191 143 189 Z" fill="#F6BC92" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 124 157 C 118 162 120 176 132 180 M 134 166 C 128 168 128 175 135 177" fill="none" stroke="#C47B52" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 282 149 C 299 144 310 155 308 171 C 305 184 292 191 277 189 Z" fill="#F6BC92" stroke="#080B11" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 296 157 C 302 162 300 176 288 180 M 286 166 C 292 168 292 175 285 177" fill="none" stroke="#C47B52" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 136 140 C 135 104 166 88 210 88 C 254 88 285 104 284 140 C 283 176 278 200 263 213 C 248 226 229 232 210 232 C 191 232 172 226 157 213 C 142 200 137 176 136 140 Z" fill="#F6BC92" stroke="#080B11" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <G clipPath="url(#cFace)">
      <Path d="M 136 96 L 284 96 L 284 132 C 266 116 240 108 210 108 C 180 108 154 116 136 132 Z" fill="#E09D72" opacity="0.65"/>
      <Path d="M 284 134 C 283 176 278 200 263 213 C 248 226 229 232 210 232 C 238 222 260 202 267 168 C 271 150 271 128 265 110 Z" fill="#E09D72" opacity="0.75"/>
      </G>
      <Path d="M 136 140 C 135 104 166 88 210 88 C 254 88 285 104 284 140 C 283 176 278 200 263 213 C 248 226 229 232 210 232 C 191 232 172 226 157 213 C 142 200 137 176 136 140 Z" fill="none" stroke="#080B11" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Ellipse cx="154" cy="184" rx="12" ry="6.5" fill="#E88D6E" opacity="0.32"/>
      <Ellipse cx="266" cy="184" rx="12" ry="6.5" fill="#E88D6E" opacity="0.32"/>
      <Path d="M 201 184 C 203 191 218 191 220 184 Z" fill="#C47B52" opacity="0.72"/>
      <Path d="M 204 172 C 198 180 199 186 207 186 M 214 185 C 216 184 218 183 218 181" fill="none" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>

      {/* Solo Mouth Switch Group */}
      {mouth === 'mouth-smile' && (
        <G>
          <Path d="M 183 198 C 200 206 223 204 239 194" fill="none" stroke="#080B11" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 237 192 L 241 196 M 182 196 L 184 200" fill="none" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 199 209 C 206 212 215 212 221 209" fill="none" stroke="#C47B52" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}
      {mouth === 'mouth-open' && (
        <G>
          <Path d="M 184 192 C 194 220 228 220 238 192 C 224 199 198 199 184 192 Z" fill="#3A1520" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 189 194 C 201 199 221 199 233 194 L 231 199 C 220 203 202 203 191 199 Z" fill="#FFFFFF"/>
          <Path d="M 200 211 C 205 205 217 205 222 211 C 217 216 205 216 200 211 Z" fill="#E4707A"/>
        </G>
      )}
      {mouth === 'mouth-sad' && (
        <G>
          <Path d="M 190 206 C 202 195 220 195 232 206" fill="none" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}
      {mouth === 'mouth-neutral' && (
        <G>
          <Path d="M 193 200 C 205 202 217 202 229 200" fill="none" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}
      {mouth === 'mouth-smirk' && (
        <G>
          <Path d="M 190 200 C 206 204 224 200 238 190" fill="none" stroke="#080B11" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 236 188 L 240 192" fill="none" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}
      {mouth === 'mouth-o' && (
        <G>
          <Ellipse cx="211" cy="201" rx="7.5" ry="9" fill="#3A1520" stroke="#080B11" strokeWidth="2.8"/>
          <Ellipse cx="211" cy="206" rx="4" ry="2.8" fill="#E4707A"/>
        </G>
      )}
      {mouth === 'mouth-sleep' && (
        <G>
          <Path d="M 198 200 C 207 205 215 205 224 200" fill="none" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}

      {/* Solo Eye Switch Group with 2.5D Gaze Parallax */}
      {eyeVariant === 'open' && (
        <G>
          <Path d="M 153 163 C 153 149 165 145 173 146 C 184 147 189 156 188 165 C 185 172 158 172 153 163 Z" fill="#FFFFFF" stroke="#080B11" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 231 163 C 231 149 243 145 251 146 C 262 147 267 156 266 165 C 263 172 236 172 231 163 Z" fill="#FFFFFF" stroke="#080B11" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
          <G transform={`translate(${gazeX} ${gazeY})`}>
            <Circle cx="172.5" cy="159.5" r="11.2" fill="url(#gIris)" stroke="#080B11" strokeWidth="1.6"/>
            <Path d="M 165.0 163.5 C 169.0 168.5 176.0 168.5 180.0 163.5" fill="none" stroke="#6B788C" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
            <Circle cx="172.5" cy="159.5" r="6.2" fill="#05070B"/>
            <Circle cx="247.5" cy="159.5" r="11.2" fill="url(#gIris)" stroke="#080B11" strokeWidth="1.6"/>
            <Path d="M 240.0 163.5 C 244.0 168.5 251.0 168.5 255.0 163.5" fill="none" stroke="#6B788C" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
            <Circle cx="247.5" cy="159.5" r="6.2" fill="#05070B"/>
          </G>
          <G transform={`translate(${hlX} ${hlY})`}>
            <Circle cx="168.7" cy="155.6" r="3.8" fill="#FFFFFF"/>
            <Circle cx="177.3" cy="164.4" r="1.6" fill="#FFFFFF" opacity="0.9"/>
            <Circle cx="243.7" cy="155.6" r="3.8" fill="#FFFFFF"/>
            <Circle cx="252.3" cy="164.4" r="1.6" fill="#FFFFFF" opacity="0.9"/>
          </G>
          <Path d="M 152 162 C 155 145 185 144 189 162" fill="none" stroke="#080B11" strokeWidth="4.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 230 162 C 233 145 263 144 267 162" fill="none" stroke="#080B11" strokeWidth="4.6" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}
      {eyeVariant === 'closed-happy' && (
        <G>
          <Path d="M 154 164 C 161 149 181 149 188 164" fill="none" stroke="#080B11" strokeWidth="4.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 232 164 C 239 149 259 149 266 164" fill="none" stroke="#080B11" strokeWidth="4.6" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}
      {eyeVariant === 'closed-relaxed' && (
        <G>
          <Path d="M 154 158 C 161 170 181 170 188 158" fill="none" stroke="#080B11" strokeWidth="4.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 159 165 L 156 169 M 171 167 L 171 171 M 183 165 L 186 169" fill="none" stroke="#080B11" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 232 158 C 239 170 259 170 266 158" fill="none" stroke="#080B11" strokeWidth="4.6" strokeLinejoin="round" strokeLinecap="round"/>
          <Path d="M 237 165 L 234 169 M 249 167 L 249 171 M 261 165 L 264 169" fill="none" stroke="#080B11" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
        </G>
      )}

      {/* Hair with Signature Forehead S-Swoop Lock */}
      <Path d="M 136 164 C 126 146 119 126 121 108 C 108 108 98 103 93 94 C 103 95 112 94 119 90 C 104 88 94 80 92 69 C 102 73 114 73 123 69 C 109 65 100 57 101 45 C 114 53 130 53 144 47 C 136 40 134 32 138 25 C 150 33 166 33 184 28 C 204 22 226 21 245 27 C 240 21 238 18 242 19 C 260 23 276 35 284 50 C 296 48 308 52 314 60 C 306 60 300 61 295 64 C 310 69 318 79 321 92 C 315 90 310 90 305 92 C 314 100 320 110 323 117 C 315 117 309 116 304 114 C 303 132 296 150 284 164 C 283 140 280 118 271 102 C 258 92 238 92 214 98 C 204 94 196 100 194 110 C 193 118 195 126 198 135 C 182 126 173 108 179 90 C 168 104 154 114 139 116 C 136 130 136 146 136 164 Z" fill="#252A32" stroke="#080B11" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 196 98 C 202 80 222 74 248 82 C 260 86 268 94 271 102 C 254 92 234 92 214 98 Z" fill="#161A20"/>
      <Path d="M 121 108 C 127 114 134 116 139 116 C 136 130 136 146 136 164 C 126 146 119 126 121 108 Z" fill="#161A20"/>
      <Path d="M 156 46 C 186 29 230 27 260 46 C 234 41 194 43 164 58 Z" fill="#3C4452"/>
      <Path d="M 116 66 C 136 56 166 52 194 58 C 168 62 140 70 122 82 Z" fill="#3C4452"/>
      <Path d="M 181 106 C 180 86 196 70 220 72 C 202 78 190 92 192 114 Z" fill="#3C4452"/>
      <Path d="M 278 64 C 294 68 305 78 310 92 C 296 82 284 76 270 74 Z" fill="#3C4452"/>
      <Path d="M 179 90 C 184 72 204 62 228 68 C 246 72 256 84 256 96" fill="none" stroke="#080B11" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 194 110 C 194 90 212 78 232 84" fill="none" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 139 116 C 152 100 166 80 182 70" fill="none" stroke="#080B11" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 119 90 C 136 86 154 78 170 66" fill="none" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 144 47 C 170 42 204 42 234 52" fill="none" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 270 56 C 280 68 282 84 276 100" fill="none" stroke="#080B11" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const BrowLeftSvg = React.memo(function BrowLeftSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <Path d="M 145 142 C 152 128 174 127 193 136 L 191 143 C 174 138 156 138 145 142 Z" fill="#080B11" stroke="#080B11" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const BrowRightSvg = React.memo(function BrowRightSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <Path d="M 275 142 C 268 128 246 127 227 136 L 229 143 C 246 138 264 138 275 142 Z" fill="#080B11" stroke="#080B11" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});

export const LightningFxSvg = React.memo(function LightningFxSvg() {
  return (
    <Svg width="100%" height="100%" viewBox={VIEWBOX}>
      <Path d="M 46 120 L 62 146 L 50 156 L 68 184 L 56 192 L 76 222" fill="none" stroke="#00F2FE" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" opacity="0.45"/>
      <Path d="M 46 120 L 62 146 L 50 156 L 68 184 L 56 192 L 76 222" fill="none" stroke="#00F2FE" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 46 120 L 62 146 L 50 156 L 68 184 L 56 192 L 76 222" fill="none" stroke="#EFFFFF" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 374 116 L 360 142 L 374 150 L 358 180 L 370 188 L 352 222" fill="none" stroke="#00F2FE" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" opacity="0.45"/>
      <Path d="M 374 116 L 360 142 L 374 150 L 358 180 L 370 188 L 352 222" fill="none" stroke="#00F2FE" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 374 116 L 360 142 L 374 150 L 358 180 L 370 188 L 352 222" fill="none" stroke="#EFFFFF" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 24 290 L 42 310 L 30 322 L 50 348" fill="none" stroke="#00F2FE" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" opacity="0.45"/>
      <Path d="M 24 290 L 42 310 L 30 322 L 50 348" fill="none" stroke="#00F2FE" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 24 290 L 42 310 L 30 322 L 50 348" fill="none" stroke="#EFFFFF" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 396 280 L 378 306 L 390 316 L 372 346" fill="none" stroke="#00F2FE" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" opacity="0.45"/>
      <Path d="M 396 280 L 378 306 L 390 316 L 372 346" fill="none" stroke="#00F2FE" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 396 280 L 378 306 L 390 316 L 372 346" fill="none" stroke="#EFFFFF" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 80 60 L 94 78 L 84 84 L 100 106" fill="none" stroke="#00F2FE" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" opacity="0.45"/>
      <Path d="M 80 60 L 94 78 L 84 84 L 100 106" fill="none" stroke="#00F2FE" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/>
      <Path d="M 80 60 L 94 78 L 84 84 L 100 106" fill="none" stroke="#EFFFFF" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/>
    </Svg>
  );
});
