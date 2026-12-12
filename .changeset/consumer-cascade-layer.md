---
'@fleetia/lagrange': major
---

배포 CSS를 `@layer lagrange`에 넣어 cascade 계약을 변경합니다. 레이어 없는 요소 reset은 낮은 specificity로도 component 스타일을 덮어씁니다. 두 레이어가 처음 등장하기 전에 `@layer reset, lagrange;`를 선언하고 전역·요소 reset을 `@layer reset { ... }`으로 감싸세요. `button, input, select, textarea { font: inherit; }`도 포함됩니다. 앱 override 레이어를 쓰면 `@layer reset, lagrange, app;` 순서를 한 번 선언합니다. 이미 레이어가 있는 import를 다시 lagrange 레이어로 감싸지 마세요. 전체 예제는 `docs/theming.md`를 참고하세요.

같은 스타일에서 CDN 글꼴 선언만 제외한 `styles.no-fonts.css`를 추가합니다. 두 CSS 진입점 중 하나만 import하세요. 기존 `styles.css`의 글꼴 로딩 기본값은 유지하며 오프라인 소비자는 로컬 글꼴이나 typography family override를 제공합니다.
