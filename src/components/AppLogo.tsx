import React, { useId } from 'react';

interface AppLogoProps {
  className?: string;
  title?: string;
}

export const AppLogo: React.FC<AppLogoProps> = ({
  className = 'w-9 h-9',
  title = 'CELE Grind Tracker Logo',
}) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `cele-logo-bg-${uid}`;
  const goldId = `cele-logo-gold-${uid}`;
  const orangeId = `cele-logo-orange-${uid}`;
  const highlightId = `cele-logo-hl-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      className={className}
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#191D23" />
          <stop offset="100%" stopColor="#121519" />
        </linearGradient>
        <linearGradient id={goldId} x1="48" y1="48" x2="464" y2="464" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6AD1B" />
          <stop offset="50%" stopColor="#E89611" />
          <stop offset="100%" stopColor="#DA8107" />
        </linearGradient>
        <radialGradient id={orangeId} cx="42%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#FF8E05" />
          <stop offset="55%" stopColor="#FA6D03" />
          <stop offset="100%" stopColor="#E65304" />
        </radialGradient>
        <linearGradient id={highlightId} x1="180" y1="190" x2="320" y2="310" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD147" />
          <stop offset="55%" stopColor="#F8A315" />
          <stop offset="100%" stopColor="#EA6707" />
        </linearGradient>
      </defs>

      {/* Rounded dark charcoal square base */}
      <rect width="512" height="512" rx="112" fill={`url(#${bgId})`} />

      {/* Thick warm amber-gold rounded outer frame */}
      <rect x="31" y="31" width="450" height="450" rx="92" stroke={`url(#${goldId})`} strokeWidth="25" />

      {/* 12-tooth golden gear wheel with dark center hole */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill={`url(#${goldId})`}
        d="
          M 239 55 H 273 C 276 55 278 57 279 60 L 285 87 C 294 89 303 91 312 94 L 331 74 C 333 72 336 71 339 73 L 368 90 C 371 91 372 94 371 97 L 363 124 C 371 130 378 137 385 144 L 411 136 C 414 135 417 136 419 139 L 436 168 C 437 171 437 174 435 176 L 415 196 C 418 205 421 214 423 224 L 451 230 C 454 231 456 233 456 236 V 276 C 456 279 454 281 451 282 L 423 288 C 421 298 418 307 415 316 L 435 336 C 437 338 437 341 436 344 L 419 373 C 417 376 414 377 411 376 L 385 368 C 378 375 371 382 363 388 L 371 415 C 372 418 371 421 368 422 L 339 439 C 336 441 333 440 331 438 L 312 418 C 303 421 294 423 285 425 L 279 452 C 278 455 276 457 273 457 H 239 C 236 457 234 455 233 452 L 227 425 C 218 423 209 421 200 418 L 181 438 C 179 440 176 441 173 439 L 144 422 C 141 421 140 418 141 415 L 149 388 C 141 382 134 375 127 368 L 101 376 C 98 377 95 376 93 373 L 76 344 C 75 341 75 338 77 336 L 97 316 C 94 307 91 298 89 288 L 61 282 C 58 281 56 279 56 276 V 236 C 56 233 58 231 61 230 L 89 224 C 91 214 94 205 97 196 L 77 176 C 75 174 75 171 76 168 L 93 139 C 95 136 98 135 101 136 L 127 144 C 134 137 141 130 149 124 L 141 97 C 140 94 141 91 144 90 L 173 73 C 176 71 179 72 181 74 L 200 94 C 209 91 218 89 227 87 L 233 60 C 234 57 236 55 239 55 Z
          M 256 109 A 147 147 0 1 0 256 403 A 147 147 0 1 0 256 109 Z
        "
      />

      {/* Inner vibrant orange medallion disc */}
      <circle cx="256" cy="256" r="127" fill={`url(#${orangeId})`} />

      {/* Dark hard hat crown dome with left & right cutout channels */}
      <path
        fill="#15181C"
        d="
          M 178 275
          C 178 234 198 205 224 194
          L 230 245
          C 231 251 241 251 241 244
          L 234 190
          C 241 188 249 187 256 187
          C 264 187 271 188 279 189
          L 273 243
          C 272 250 282 251 283 244
          L 289 193
          C 316 204 334 234 334 275
          C 309 283 283 288 256 288
          C 229 288 203 283 178 275
          Z
        "
      />

      {/* Golden highlight stripe along left dome contour & left crown rib */}
      <path
        fill={`url(#${highlightId})`}
        d="
          M 192 263
          C 192 241 202 223 219 211
          L 220 218
          C 206 229 198 244 196 263
          Z
        "
      />
      <path
        fill={`url(#${highlightId})`}
        d="
          M 243 194
          L 249 242
          C 249.5 245 253 245 252.5 241
          L 247 194
          Z
        "
      />

      {/* Curved lower hard hat brim */}
      <path
        fill="#15181C"
        d="
          M 173 283
          C 200 293 228 298 256 298
          C 284 298 312 293 339 283
          C 347 280 352 290 345 297
          C 324 311 291 318 256 318
          C 221 318 188 311 167 297
          C 160 290 165 280 173 283
          Z
        "
      />
      {/* Brim golden specular highlight curve */}
      <path
        stroke="#F8B11B"
        strokeWidth="3.5"
        strokeLinecap="round"
        d="M 175 292 C 198 303 226 309 256 310"
      />
    </svg>
  );
};
