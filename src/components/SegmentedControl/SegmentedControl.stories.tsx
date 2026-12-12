import type { ReactElement } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import { ThemeRoot } from '../../theme/ThemeRoot';
import { Stack } from '../Layout/Layout';
import { Text } from '../Typography/Typography';
import { Segment, SegmentedControl } from './SegmentedControl';

const STATUS_SEGMENTS = (
  <>
    <Segment count={128} value="all">
      전체
    </Segment>
    <Segment count={24} value="active">
      진행
    </Segment>
    <Segment count={6} value="held">
      보류
    </Segment>
    <Segment count={98} value="done">
      완료
    </Segment>
  </>
);

const VIEW_SEGMENTS = (
  <>
    <Segment value="list">목록</Segment>
    <Segment value="grid">격자</Segment>
    <Segment value="table">표</Segment>
  </>
);

function Labelled({
  children,
  id,
  label,
}: {
  children: ReactElement;
  id: string;
  label: string;
}): ReactElement {
  return (
    <section aria-labelledby={id}>
      <Text as="p" id={id} variant="label" weight="strong">
        {label}
      </Text>
      {children}
    </section>
  );
}

const meta = {
  title: 'Components/Choice/SegmentedControl',
  id: 'components-segmentedcontrol',
  component: SegmentedControl,
  subcomponents: { Segment },
  decorators: [
    (Story) => (
      <ThemeRoot className="lagrange-story lagrange-story--compact">
        <Story />
      </ThemeRoot>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Boxed toggle tabs that switch a view, filter, or period immediately. The selected segment is filled, arrow keys move focus and selection together, and disabled segments are skipped.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['default', 'compact'],
    },
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    'aria-label': '작업 상태',
    children: STATUS_SEGMENTS,
    defaultValue: 'all',
  },
};

export const Variants: Story = {
  args: {
    'aria-label': '보기 방식',
    children: VIEW_SEGMENTS,
  },
  render: (): ReactElement => (
    <Stack gap="xl">
      <Labelled id="segmented-default-heading" label="Default · count">
        <SegmentedControl aria-label="작업 상태" defaultValue="active">
          {STATUS_SEGMENTS}
        </SegmentedControl>
      </Labelled>
      <Labelled id="segmented-compact-heading" label="Compact">
        <SegmentedControl
          aria-label="보기 방식"
          defaultValue="list"
          size="compact"
        >
          {VIEW_SEGMENTS}
        </SegmentedControl>
      </Labelled>
      <Labelled id="segmented-fill-heading" label="Fill">
        <SegmentedControl aria-label="조회 단위" defaultValue="week" fill>
          <Segment value="day">일</Segment>
          <Segment value="week">주</Segment>
          <Segment value="month">월</Segment>
          <Segment value="quarter">분기</Segment>
        </SegmentedControl>
      </Labelled>
    </Stack>
  ),
};

export const States: Story = {
  args: {
    'aria-label': '조회 단위',
    children: VIEW_SEGMENTS,
  },
  render: (): ReactElement => (
    <Stack gap="xl">
      <Labelled id="segmented-unselected-heading" label="No selection">
        <SegmentedControl aria-label="선택 없는 조회 단위">
          <Segment value="day">일</Segment>
          <Segment value="week">주</Segment>
          <Segment value="month">월</Segment>
        </SegmentedControl>
      </Labelled>
      <Labelled id="segmented-item-disabled-heading" label="Segment disabled">
        <SegmentedControl aria-label="일부 비활성 조회 단위" defaultValue="day">
          <Segment value="day">일</Segment>
          <Segment value="week">주</Segment>
          <Segment disabled value="month">
            월
          </Segment>
        </SegmentedControl>
      </Labelled>
      <Labelled id="segmented-disabled-heading" label="Group disabled">
        <SegmentedControl
          aria-label="비활성 조회 단위"
          defaultValue="day"
          disabled
        >
          <Segment value="day">일</Segment>
          <Segment value="week">주</Segment>
          <Segment value="month">월</Segment>
        </SegmentedControl>
      </Labelled>
    </Stack>
  ),
};

export const Accessibility: Story = {
  args: {
    'aria-label': '키보드 작업 상태',
    children: (
      <>
        <Segment value="all">전체</Segment>
        <Segment value="active">진행</Segment>
        <Segment disabled value="held">
          보류
        </Segment>
        <Segment value="done">완료</Segment>
      </>
    ),
    defaultValue: 'all',
  },
  play: async ({ canvas, userEvent }): Promise<void> => {
    const all = canvas.getByRole('radio', { name: '전체' });
    const active = canvas.getByRole('radio', { name: '진행' });
    const done = canvas.getByRole('radio', { name: '완료' });

    await userEvent.tab();
    await expect(all).toHaveFocus();

    await userEvent.keyboard('[ArrowRight]');
    await expect(active).toHaveFocus();
    await expect(active).toHaveAttribute('aria-checked', 'true');

    await userEvent.keyboard('[ArrowRight]');
    await expect(done).toHaveFocus();
    await expect(done).toHaveAttribute('aria-checked', 'true');

    await userEvent.keyboard('[Home]');
    await expect(all).toHaveFocus();
    await expect(all).toHaveAttribute('aria-checked', 'true');
  },
};

export const NotifyOnReselect: Story = {
  args: {
    value: 'left',
    notifyOnReselect: true,
    'aria-label': 'Text alignment',
    children: (
      <>
        <Segment value="left">Left</Segment>
        <Segment value="center">Center</Segment>
        <Segment value="right">Right</Segment>
      </>
    ),
  },
};
