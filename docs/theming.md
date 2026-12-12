# Theming Lagrange

Lagrange의 theme API는 raw palette를 component에 직접 연결하지 않고, 의미와 구현 결정을 분리합니다.

```text
primitiveTokens
  └─ semanticTokens
       └─ componentTokens

themeVars (raw authoring contract)
  └─ semanticVars (semantic fallback)
       └─ componentVars (component fallback)
            └─ component styles
```

| Layer             | 책임                                             | 예시                                               |
| ----------------- | ------------------------------------------------ | -------------------------------------------------- |
| `primitiveTokens` | 의미가 없는 raw scale과 palette                  | `palette.aubergine`, `space.sm`                    |
| `semanticTokens`  | 화면 전체에서 공유하는 역할                      | `color.surface.canvas`, `color.status.critical`    |
| `componentTokens` | component가 semantic 역할을 사용하는 방식        | `button.primaryBackground`, `table.headerSurface`  |
| `themeVars`       | stable CSS variable contract                     | `--lagrange-semantic-color-surface-canvas`         |
| `semanticVars`    | derived semantic 역할을 use site에서 해석하는 값 | `interaction.primary` → `content.accent`           |
| `componentVars`   | component override와 semantic 기본값을 합성한 값 | `button.primaryBackground` → `interaction.primary` |

Application code는 layout 계산처럼 raw scale이 필요한 경우를 제외하면 semantic 또는 component 역할을 선택합니다. 새 component stylesheet에서 legacy `tokens`와 `vars`를 직접 사용하지 않습니다.

Navigation, overlay, range control은 각각 `component.navigation`, `component.overlay`, `component.range` contract를 공유합니다. 이 slot은 Breadcrumb/Tabs, Dialog/ContextMenu, RangeField처럼 같은 시각 역할을 공유하는 component 사이의 theme 일관성을 유지합니다.

`ColorPicker`도 기존 control·overlay·range contract를 조합합니다. Hue wheel의 spectrum과 선택한 색은 편집하는 색상 데이터이므로 brand accent로 대체하지 않습니다.

## Public API

Theme authoring API는 React component와 분리된 subpath에서 가져올 수 있습니다.

```ts
import {
  componentVars,
  componentTokens,
  createSelectIndicatorTexture,
  createThemeTokens,
  lagrangeTheme,
  lagrangeThemeClass,
  primitiveTokens,
  semanticVars,
  semanticTokens,
  themeVars,
  type LagrangeTheme,
  type LagrangeThemeOverrides,
} from '@fleetia/lagrange/theme';
```

- `lagrangeTheme`은 모든 contract leaf를 채운 기본 theme value입니다.
- `lagrangeThemeClass`는 package stylesheet에 compile된 기본 class입니다.
- `createThemeTokens`는 partial override를 기본 theme과 합쳐 완전한 `LagrangeTheme`을 반환하는 pure function입니다.
- `createSelectIndicatorTexture`는 custom control color를 encoded Select indicator asset으로 만듭니다.
- `themeVars`의 variable name은 public contract이며 plain CSS에서도 사용할 수 있습니다.
- `semanticVars`와 `componentVars`는 fallback을 포함한 effective value입니다. Lagrange component stylesheet는 이 둘을 사용합니다.

`tokens`, `vars`, `themeClass`는 이전 consumer를 위한 compatibility facade입니다. 새 code에서는 각각 `primitiveTokens`, `themeVars`, `lagrangeThemeClass`를 사용합니다.

## Complete theme replacement

완전히 다른 theme boundary는 consumer가 Vanilla Extract integration을 소유하고 build time에 class를 만듭니다. Lagrange는 runtime `ThemeProvider`나 theme object context를 요구하지 않습니다.

```bash
pnpm add -D @vanilla-extract/css @vanilla-extract/vite-plugin
```

Vite consumer는 plugin을 application config에 등록합니다.

```ts
// vite.config.ts
import react from '@vitejs/plugin-react';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), vanillaExtractPlugin()],
});
```

```ts
// brandTheme.css.ts
import { createTheme } from '@vanilla-extract/css';
import {
  createSelectIndicatorTexture,
  createThemeTokens,
  themeVars,
} from '@fleetia/lagrange/theme';

export const brandThemeClass = createTheme(
  themeVars,
  createThemeTokens({
    semantic: {
      colorScheme: 'light',
      color: {
        surface: {
          canvas: '#e8e3d3',
          raised: '#f4efe1',
          muted: '#d8d1bd',
        },
        content: {
          primary: '#253138',
          secondary: '#5b676b',
          accent: '#214f5d',
          onAccent: '#f7f1e2',
        },
      },
      material: {
        canvasTexture: 'none',
      },
    },
    component: {
      control: {
        selectIndicator: createSelectIndicatorTexture('#214f5d'),
      },
      table: {
        headerSurface: '#cbd3ca',
      },
    },
  }),
);
```

```tsx
import type { ReactElement } from 'react';
import { ThemeRoot } from '@fleetia/lagrange';
import { brandThemeClass } from './brandTheme.css';

export function Root(): ReactElement {
  return <ThemeRoot themeClassName={brandThemeClass}>...</ThemeRoot>;
}
```

`themeClassName`은 default class를 함께 붙이지 않고 교체합니다. 두 complete theme class의 source order가 우연히 결과를 결정하지 않게 하기 위한 동작입니다.

## Partial CSS override

Build tool에 Vanilla Extract를 추가하지 않는 application은 stable CSS variable을 override할 수 있습니다. 이 경우 `themeClassName`이 아니라 일반 `className`을 사용해 complete default theme을 유지합니다.

```css
.brand-surface {
  --lagrange-semantic-color-content-accent: #294f59;
  --lagrange-semantic-color-interaction-primary: #294f59;
  --lagrange-semantic-color-interaction-primary-hover: #7a5736;
}
```

```tsx
<ThemeRoot className="brand-surface">...</ThemeRoot>
```

배포 CSS의 모든 theme·component 규칙은 `@layer lagrange` 안에 있습니다. 레이어 없는 application CSS는 import 순서와 무관하게 이 레이어보다 우선하므로 `className`으로 색·크기·여백·배치를 덮어쓸 수 있습니다. `.theme` 같은 사용자 class에서 theme 변수를 재정의할 때도 동일합니다. 소비자도 named layer를 쓴다면 `@layer lagrange, app;`처럼 순서를 지정하세요. Inline style과 `!important`의 일반 cascade 규칙은 그대로 적용됩니다. Default theme은 derived semantic variable과 component variable을 fallback으로 해석하므로, 하위 element에서 base semantic variable 하나만 바꿔도 연결된 component에 전파됩니다.

### Cascade migration

`@layer lagrange` 도입은 cascade 계약을 바꾸는 major 변경입니다. 레이어 없는 규칙은 선택자 명시도가 낮아도 named layer의 일반 선언보다 우선합니다. 따라서 `button, input, select, textarea { font: inherit; }` 같은 전역 reset을 레이어 밖에 두면 Lagrange의 글꼴·크기까지 덮어씁니다. 요소·전역 reset은 반드시 `lagrange`보다 앞선 레이어로 옮깁니다.

앱 CSS 진입점의 첫 줄에서 순서를 한 번 선언하세요. 앱이 named layer를 쓰지 않으면 `@layer reset, lagrange;`만으로 충분합니다. 앱 override도 레이어에 넣는다면 다음처럼 `app`을 마지막에 둡니다. 이 선언은 각 레이어가 처음 등장하기 전에 로드되어야 합니다.

```css
@layer reset, lagrange, app;
@import '@fleetia/lagrange/styles.css';

@layer reset {
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  button,
  input,
  select,
  textarea {
    font: inherit;
  }
}

@layer app {
  .editor-save {
    font-size: 0.875rem;
  }
}
```

`styles.no-fonts.css`도 같은 순서를 적용합니다. 배포 CSS 자체가 `lagrange` 레이어를 포함하므로 import에 `layer(lagrange)`를 다시 붙이지 않습니다. 의도한 component override는 레이어 없는 class 또는 `app`에 두고, 광범위한 요소 reset과 분리합니다. 이는 일반 선언의 순서이며 `!important` 선언은 레이어 우선순위가 반대이므로 reset에 사용하지 않습니다.

특정 component만 조정하려면 component variable을 직접 override합니다.

```css
.dense-ledger {
  --lagrange-component-table-row-height: 1.375rem;
  --lagrange-component-table-header-surface: #d6d1be;
}
```

## Nested boundaries

독립된 theme class는 application 안에 중첩할 수 있습니다.

```tsx
<ThemeRoot>
  <MainApplication />
  <ThemeRoot themeClassName={brandThemeClass}>
    <EmbeddedLedger />
  </ThemeRoot>
</ThemeRoot>
```

이미 상위 element가 complete theme contract를 제공한다면 `themeClassName={null}`로 default class 없이 inheritance만 사용할 수 있습니다.

기본 `ThemeRoot`를 complete custom theme 안에 다시 중첩하면 semantic/component override를 default 값으로 reset합니다. 반대로 바깥 theme을 그대로 이어받아야 하는 boundary만 `themeClassName={null}`을 사용합니다.

## Material tokens

Paper grain도 `semantic.material.canvasTexture`와 `canvasTextureSize`에 포함됩니다. Color token만 교체하고 기존 Lagrange pigment texture가 남는 theme leak을 막기 위한 경계입니다. Custom theme은 data URI, CSS gradient 또는 `none`을 사용할 수 있습니다.

Select indicator처럼 CSS image 자체에 색이 포함되는 asset은 `component.control.selectIndicator`로 교체합니다. Custom control palette에서는 `createSelectIndicatorTexture(color)`로 theme에 맞는 image value를 생성합니다. Native date/time control의 밝기는 `semantic.colorScheme`에서 `light`, `dark` 또는 browser가 지원하는 조합으로 지정합니다.

## Authoring rules

- Primitive name과 raw `themeVars`를 component stylesheet에서 직접 사용하지 않습니다. `semanticVars` 또는 `componentVars`를 사용합니다.
- 같은 default color를 사용하더라도 의미가 다르면 semantic/component slot을 분리합니다.
- Shared intent는 semantic token에서, 단일 component의 예외는 component token에서 바꿉니다.
- Theme override는 layout shift를 피하도록 focus/error state의 border width와 control size를 일관되게 유지합니다.
- Stable CSS variable을 rename하거나 제거하는 변경은 public API 변경으로 취급합니다.

## Offline fonts and CSP

기본 `@fleetia/lagrange/styles.css`는 Eulyoo1945의 jsDelivr `@font-face`를 포함합니다. 오프라인 앱이나 외부 font 요청을 허용하지 않는 CSP에서는 아래 진입점만 import합니다. 두 stylesheet를 함께 import하지 않습니다.

```ts
import '@fleetia/lagrange/styles.no-fonts.css';
```

`styles.no-fonts.css`는 `@font-face`만 제외하고 같은 theme·component 규칙을 제공합니다. 앱이 로컬 `@font-face`로 Eulyoo1945를 등록하거나 다음 세 변수를 자신의 글꼴로 바꿉니다. 이름을 바꾸지 않으면 기본 serif fallback을 사용합니다.

```css
.theme {
  --lagrange-semantic-typography-family-ui: 'App Serif', serif;
  --lagrange-semantic-typography-family-display: 'App Serif', serif;
  --lagrange-semantic-typography-family-data: 'App Serif', serif;
}
```

기본 font 선언은 cascade layer 밖에 있습니다. `pnpm build`는 두 배포 CSS의 rule이 모두 `lagrange`에 속하는지와 font 제외본의 스타일이 같은지 검사합니다.
