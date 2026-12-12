import type { ReactElement } from 'react';
import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import { ThemeRoot } from '../../theme/ThemeRoot';
import { Button } from '../Button/Button';
import { FormField } from '../FormField/FormField';
import { Stack } from '../Layout/Layout';
import { Text } from '../Typography/Typography';
import { NumberField, type NumberFieldHandle } from './NumberField';

const meta = {
  title: 'Components/Input/NumberField',
  id: 'components-numberfield',
  component: NumberField,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          '편집 중에는 숫자 문자열을 보존하고 blur 뒤 포맷합니다. stepping은 role과 무관하게 기본 off이며 spinbutton에는 stepping을 함께 지정합니다. steppingKeys="all"은 방향키 한 단계·Page 키 10단계·Home/End 경계 이동을, "arrows"는 위아래 방향키만 처리합니다. Shift 조합은 기존 편집 동작을 유지합니다. 거부된 증감은 초안을 유지하고 controlled 증감의 낙관적 표시는 blur에서 prop 값으로 돌아갑니다. stepValidation="none"은 배수 검증만 끕니다.',
      },
    },
  },
  tags: ['autodocs'],
  args: {
    'aria-label': '수량',
    defaultValue: '12500.50',
  },
  argTypes: {
    stepping: { control: 'boolean' },
    steppingKeys: {
      control: 'select',
      options: ['all', 'arrows'],
      table: { defaultValue: { summary: 'all' } },
    },
    stepValidation: { control: 'select', options: ['multiple', 'none'] },
  },
} satisfies Meta<typeof NumberField>;

export default meta;

type Story = StoryObj<typeof meta>;

function ControlledNumberField(): ReactElement {
  const [rawValue, setRawValue] = useState('12500.50');

  return (
    <ThemeRoot>
      <FormField description={`raw: ${rawValue}`} label="측정값">
        <NumberField
          onRawValueChange={setRawValue}
          prefix="≈"
          suffix="units"
          value={rawValue}
        />
      </FormField>
    </ThemeRoot>
  );
}

export const Default: Story = {
  render: (args): ReactElement => (
    <ThemeRoot>
      <NumberField {...args} />
    </ThemeRoot>
  ),
};

export const Variants: Story = {
  render: (): ReactElement => (
    <ThemeRoot>
      <Stack gap="md">
        <FormField label="접두·접미">
          <NumberField defaultValue="12500" prefix="≈" suffix="units" />
        </FormField>
        <FormField label="음수">
          <NumberField defaultValue="-42.75" />
        </FormField>
        <FormField label="포맷 없음">
          <NumberField defaultValue="12500.50" formatOnBlur={false} />
        </FormField>
      </Stack>
    </ThemeRoot>
  ),
};

export const States: Story = {
  render: (): ReactElement => (
    <ThemeRoot>
      <Stack gap="md">
        <FormField label="기본">
          <NumberField defaultValue="12500" />
        </FormField>
        <FormField label="읽기 전용">
          <NumberField defaultValue="12500" readOnly />
        </FormField>
        <FormField label="비활성">
          <NumberField defaultValue="12500" disabled />
        </FormField>
        <FormField error="숫자를 확인하세요." label="오류">
          <NumberField defaultValue="-12" />
        </FormField>
      </Stack>
    </ThemeRoot>
  ),
};

export const Accessibility: Story = {
  render: (): ReactElement => (
    <Stack gap="sm">
      <ControlledNumberField />
      <Text variant="caption">
        포커스 중에는 raw string, blur 후에는 formatted string을 표시합니다.
      </Text>
    </Stack>
  ),
  play: async ({ canvas, userEvent }): Promise<void> => {
    const input = canvas.getByRole('textbox', { name: '측정값' });

    await userEvent.click(input);
    await expect(input).toHaveValue('12500.50');
    await userEvent.clear(input);
    await userEvent.type(input, '9876.50');
    await userEvent.tab();
    await expect(input).toHaveValue('9,876.50');
    await expect(canvas.getByText('raw: 9876.50')).toBeVisible();
  },
};

function CommitExample(): ReactElement {
  const [value, setValue] = useState('12');
  const [error, setError] = useState('');
  return (
    <ThemeRoot className="lagrange-story lagrange-story--compact">
      <FormField
        label="Type size"
        error={error}
        description="8–72 pt, in half-point steps"
      >
        <NumberField
          value={value}
          min={8}
          max={72}
          step={0.5}
          suffix="pt"
          onCommit={(next) => {
            setValue(next === null ? '' : String(next));
            setError('');
          }}
          onCommitError={() => setError('Use 8–72 pt in half-point steps.')}
          onRawValueChange={() => setError('')}
        />
      </FormField>
    </ThemeRoot>
  );
}
export const CommitEditing: Story = {
  render: (): ReactElement => <CommitExample />,
  play: async ({ canvas, userEvent }): Promise<void> => {
    const input = canvas.getByRole('textbox', { name: 'Type size' });
    await userEvent.clear(input);
    await userEvent.type(input, '13.50');
    await expect(input).toHaveValue('13.50');
    await userEvent.keyboard('{Enter}');
    await expect(input).toHaveValue('13.5');
    await userEvent.clear(input);
    await userEvent.type(input, '100');
    await userEvent.tab();
    await expect(input).toHaveValue('13.5');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
  },
};

function ValidatedCommitExample(): ReactElement {
  const [value, setValue] = useState('12');
  const [resetKey, setResetKey] = useState(0);
  const [error, setError] = useState('');
  return (
    <ThemeRoot>
      <FormField
        label="문단 간격"
        error={error}
        description="0.5 pt 단위, 13 pt는 예약된 값입니다. Escape로 초안을 버립니다."
      >
        <NumberField
          value={value}
          resetKey={resetKey}
          min={0}
          max={72}
          step={0.5}
          suffix="pt"
          validate={(next) =>
            next === 13 ? '13 pt는 예약된 값입니다.' : undefined
          }
          onCommit={(next) => {
            setValue(next === null ? '' : String(next));
            setError('');
          }}
          onCommitError={(_raw, message) =>
            setError(message ?? '0–72 pt를 0.5 pt 단위로 입력하세요.')
          }
          onRawValueChange={() => setError('')}
          onKeyDown={(event) => {
            if (
              event.key === 'Escape' &&
              !event.nativeEvent.isComposing &&
              event.keyCode !== 229
            ) {
              event.preventDefault();
              setResetKey((current) => current + 1);
              setError('');
            }
          }}
        />
      </FormField>
    </ThemeRoot>
  );
}

export const ResetAndValidation: Story = {
  render: ValidatedCommitExample,
  play: async ({ canvas, userEvent }): Promise<void> => {
    const input = canvas.getByRole('textbox', { name: '문단 간격' });
    await userEvent.clear(input);
    await userEvent.type(input, '13{Enter}');
    await expect(input).toHaveValue('12');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await userEvent.clear(input);
    await userEvent.type(input, '15{Escape}');
    await expect(input).toHaveFocus();
    await expect(input).toHaveValue('12');
    await expect(input).not.toHaveAttribute('aria-invalid');
    await userEvent.clear(input);
    await userEvent.type(input, '14{Enter}');
    await expect(input).toHaveValue('14');
  },
};

function SteppingExample(): ReactElement {
  const [value, setValue] = useState('10.25');
  const [draft, setDraft] = useState<number | null | undefined>(undefined);
  const [reason, setReason] = useState('아직 확정하지 않음');
  const [error, setError] = useState('');
  return (
    <ThemeRoot>
      <FormField
        label="크기"
        error={error}
        description="0–72 pt. 방향키 0.1, Page 키 1, Shift 조합은 기존 편집 동작. 직접 입력은 10.25도 허용합니다."
      >
        <NumberField
          value={value}
          min={0}
          max={72}
          step={0.1}
          stepValidation="none"
          stepping
          role="spinbutton"
          suffix="pt"
          onDraftChange={setDraft}
          onRawValueChange={() => setError('')}
          onCommit={(next, details) => {
            setValue(next === null ? '' : String(next));
            setReason(details.reason);
            setError('');
          }}
          onCommitError={(_raw, message) =>
            setError(message ?? '0–72 pt를 입력하세요.')
          }
        />
      </FormField>
      <Text as="p">
        초안:{' '}
        {draft === undefined
          ? '없음'
          : draft === null
            ? '유효하지 않음'
            : draft}{' '}
        / 확정: {value} / 사유: {reason}
      </Text>
    </ThemeRoot>
  );
}

export const KeyboardStepping: Story = {
  render: SteppingExample,
  play: async ({ canvas, userEvent }): Promise<void> => {
    const input = canvas.getByRole('spinbutton', { name: '크기' });
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowUp}');
    await expect(input).toHaveValue('10.35');
    await expect(input).toHaveAttribute('aria-valuenow', '10.35');
    await userEvent.keyboard('{Shift>}{ArrowDown}{PageUp}{PageDown}{/Shift}');
    await expect(input).toHaveValue('10.35');
    await userEvent.keyboard('{PageUp}');
    await expect(input).toHaveValue('11.35');
    await userEvent.clear(input);
    await userEvent.type(input, '10.25');
    await expect(
      canvas.getByText('초안: 10.25 / 확정: 11.35 / 사유: step'),
    ).toBeVisible();
    await userEvent.keyboard('{Enter}');
    await expect(input).toHaveValue('10.25');
    await expect(
      canvas.getByText('초안: 없음 / 확정: 10.25 / 사유: enter'),
    ).toBeVisible();
    await userEvent.keyboard('{End}');
    await expect(input).toHaveValue('72');
  },
};

export const ArrowsOnly: Story = {
  args: {
    defaultValue: '10.25',
    stepping: true,
    steppingKeys: 'arrows',
    step: 0.1,
    stepValidation: 'none',
    min: 0,
    max: 72,
    role: 'spinbutton',
    suffix: 'pt',
  },
  render: Default.render,
  play: async ({ canvas, userEvent }): Promise<void> => {
    const input = canvas.getByRole('spinbutton', { name: '수량' });
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowUp}');
    await expect(input).toHaveValue('10.35');
    await userEvent.keyboard('{PageUp}{PageDown}{Home}{End}');
    await expect(input).toHaveValue('10.35');
    await userEvent.keyboard('{ArrowDown}');
    await expect(input).toHaveValue('10.25');
  },
};

function DraftControlsExample(): ReactElement {
  const controls = useRef<NumberFieldHandle>(null);
  const [value, setValue] = useState('12');
  const [reason, setReason] = useState('없음');
  return (
    <ThemeRoot>
      <FormField
        label="문단 간격"
        description="단추가 포커스를 유지해도 초안을 확정하거나 버립니다."
      >
        <NumberField
          value={value}
          commitRef={controls}
          suffix="pt"
          onCommit={(next, details) => {
            setValue(next === null ? '' : String(next));
            setReason(details.reason);
          }}
        />
      </FormField>
      <Button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          controls.current?.commit();
        }}
      >
        확정
      </Button>
      <Button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => controls.current?.cancel()}
      >
        초안 버리기
      </Button>
      <Text as="p">확정 사유: {reason}</Text>
    </ThemeRoot>
  );
}

export const ExplicitDraftControls: Story = {
  render: DraftControlsExample,
  play: async ({ canvas, userEvent }): Promise<void> => {
    const input = canvas.getByRole('textbox', { name: '문단 간격' });
    await userEvent.clear(input);
    await userEvent.type(input, '14.25');
    await userEvent.click(canvas.getByRole('button', { name: '확정' }));
    await expect(input).toHaveFocus();
    await expect(input).toHaveValue('14.25');
    await expect(canvas.getByText('확정 사유: imperative')).toBeVisible();
    await userEvent.clear(input);
    await userEvent.type(input, '16');
    await userEvent.click(canvas.getByRole('button', { name: '초안 버리기' }));
    await expect(input).toHaveFocus();
    await expect(input).toHaveValue('14.25');
  },
};
