import type { CSSProperties, ReactElement } from 'react';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import { ThemeRoot } from '../../theme/ThemeRoot';
import { tokens } from '../../theme/tokens';
import { Action } from '../Action/Action';
import { Combobox } from '../Combobox';
import { NumberField } from '../NumberField';
import { Segment, SegmentedControl } from '../SegmentedControl';
import { Toolbar, type ToolbarBoundary } from './Toolbar';

const BOUNDARIES: readonly ToolbarBoundary[] = [
  'none',
  'weak',
  'boundary',
  'structural',
];

const LABEL_STYLE: CSSProperties = {
  margin: 0,
  color: tokens.color.inkMuted,
  fontFamily: tokens.font.data,
  fontSize: tokens.fontSize.caption,
};

function AccessibleToolbarStory(): ReactElement {
  const [message, setMessage] = useState('선택 대기');

  return (
    <div style={{ display: 'grid', gap: tokens.space.md }}>
      <Toolbar label="거래 편집 도구">
        <Action onClick={() => setMessage('거래 추가 선택됨')}>
          거래 추가
        </Action>
        <Action onClick={() => setMessage('내보내기 선택됨')} variant="quiet">
          내보내기
        </Action>
      </Toolbar>
      <output aria-live="polite" role="status">
        {message}
      </output>
    </div>
  );
}

const meta = {
  title: 'Components/Structure/Toolbar',
  id: 'components-toolbar',
  component: Toolbar,
  args: {
    children: [
      <Action key="add">거래 추가</Action>,
      <Action key="export" variant="quiet">
        내보내기
      </Action>,
    ],
    label: '거래 도구',
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Toolbar는 controls를 labelled group으로 묶고 native Tab order를 유지합니다. role="toolbar"를 지정하면 버튼 묶음의 roving과 방향키 탐색을 지원하며 입력·복합 위젯은 자체 Tab 정지점을 유지합니다.',
      },
    },
  },
  decorators: [
    (Story) => (
      <ThemeRoot style={{ padding: tokens.space.xl }}>
        <Story />
      </ThemeRoot>
    ),
  ],
  tags: ['autodocs'],
  argTypes: {
    align: {
      control: 'select',
      options: ['start', 'end', 'between'],
    },
    boundary: {
      control: 'select',
      options: BOUNDARIES,
    },
  },
} satisfies Meta<typeof Toolbar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Variants: Story = {
  render: (): ReactElement => (
    <div style={{ display: 'grid', gap: tokens.space.lg }}>
      {BOUNDARIES.map((boundary) => (
        <div key={boundary}>
          <p style={LABEL_STYLE}>{boundary}</p>
          <Toolbar boundary={boundary} label={`${boundary} 거래 도구`}>
            <Action size="compact">추가</Action>
            <Action size="compact" variant="quiet">
              내보내기
            </Action>
          </Toolbar>
        </div>
      ))}
    </div>
  ),
};

export const States: Story = {
  render: (): ReactElement => (
    <div style={{ maxWidth: '20rem' }}>
      <Toolbar boundary="structural" label="좁은 화면 거래 도구" wrap>
        <Action size="compact">추가</Action>
        <Action size="compact">복제</Action>
        <Action size="compact" variant="quiet">
          내보내기
        </Action>
        <Action disabled size="compact" variant="critical">
          삭제
        </Action>
      </Toolbar>
    </div>
  ),
};

export const Accessibility: Story = {
  render: AccessibleToolbarStory,
  play: async ({ canvas, userEvent }): Promise<void> => {
    const group = canvas.getByRole('group', { name: '거래 편집 도구' });
    const addAction = canvas.getByRole('button', { name: '거래 추가' });
    const exportAction = canvas.getByRole('button', { name: '내보내기' });

    await expect(group).toBeVisible();
    await userEvent.tab();
    await expect(addAction).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent(
      '거래 추가 선택됨',
    );
    await userEvent.tab();
    await expect(exportAction).toHaveFocus();
  },
};

export const CompactToolbar: Story = {
  args: {
    label: 'Text formatting',
    role: 'toolbar',
    density: 'compact',
    boundary: 'none',
    children: (
      <>
        <button type="button">Bold</button>
        <button type="button" disabled>
          Unavailable
        </button>
        <button type="button">Italic</button>
      </>
    ),
  },
};

function MixedControlsToolbar(): ReactElement {
  const [revision, setRevision] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setRevision((value) => value + 1)}>
        Before toolbar
      </button>
      <Toolbar
        label="Mixed formatting"
        role="toolbar"
        density="compact"
        data-revision={revision}
      >
        <button type="button">Bold</button>
        <button type="button">Italic</button>
        <input aria-label="Search" />
        <Combobox
          aria-label="Font"
          options={[{ label: 'Serif', value: 'serif' }]}
        />
        <NumberField aria-label="Size" defaultValue="12" onCommit={() => {}} />
        <SegmentedControl aria-label="Alignment" defaultValue="left">
          <Segment value="left">Left</Segment>
          <Segment value="right">Right</Segment>
        </SegmentedControl>
        <button type="button">Clear</button>
        <button type="button">Apply</button>
      </Toolbar>
      <button type="button">After toolbar</button>
    </>
  );
}

export const MixedControls: Story = { render: MixedControlsToolbar };
