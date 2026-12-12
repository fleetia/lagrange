import { StrictMode, useRef, useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Action,
  Button,
  FormField,
  Heading,
  Inline,
  NumberField,
  Rule,
  Stack,
  Text,
  ThemeRoot,
  type NumberFieldHandle,
} from '@fleetia/lagrange';

import '@fleetia/lagrange/styles.css';
import { brandThemeClass } from './brandTheme.css';
import './consumer.css';

export function ConsumerApp(): ReactElement {
  const number = useRef<NumberFieldHandle>(null);
  const [size, setSize] = useState('10.25');
  const [preview, setPreview] = useState<number | null | undefined>(undefined);
  return (
    <ThemeRoot className="consumer-shell" themeClassName={brandThemeClass}>
      <Stack gap="lg">
        <Stack gap="xs">
          <Text tone="muted" variant="caption" weight="strong">
            EXTERNAL CONSUMER · WORKSPACE PROTOCOL
          </Text>
          <Heading level={1} variant="display">
            Lagrange is connected.
          </Heading>
          <Text as="p" tone="muted">
            This Vite app imports the public package entry and its exported
            stylesheet.
          </Text>
        </Stack>
        <Rule variant="structural" />
        <Inline gap="lg" justify="between">
          <Text variant="data">@fleetia/lagrange · workspace:*</Text>
          <Action size="compact">새 기록</Action>
        </Inline>
        <FormField
          label="Type size"
          description={`Preview: ${preview === undefined ? 'none' : preview === null ? 'invalid' : preview}`}
        >
          <NumberField
            commitRef={number}
            value={size}
            suffix="pt"
            min={1}
            max={72}
            step={0.1}
            stepValidation="none"
            stepping
            steppingKeys="arrows"
            role="spinbutton"
            onDraftChange={setPreview}
            onCommit={(next) => setSize(next === null ? '' : String(next))}
          />
        </FormField>
        <Inline gap="sm">
          <Button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              number.current?.commit();
            }}
          >
            Apply size
          </Button>
          <Button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              number.current?.cancel();
            }}
          >
            Cancel draft
          </Button>
        </Inline>
      </Stack>
    </ThemeRoot>
  );
}

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Consumer root element was not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <ConsumerApp />
  </StrictMode>,
);
