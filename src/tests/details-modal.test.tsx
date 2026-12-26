import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Providers } from '@/app/Providers';
import { ContentRail } from '@/components/catalog/ContentRail';
import { VideoDetailsModal } from '@/components/details/VideoDetailsModal';
import { testServices, video } from './fixtures';

const list = ['silicon', 'edge', 'latency'].map((id) => video(id, { title: id }));
let root: HTMLElement;
const open = (path = '/') => {
  const router = createMemoryRouter([{ path: '/', element: <><ContentRail title="Rail" videos={list} /><VideoDetailsModal /></> }], { initialEntries: ['/start', path], initialIndex: 1 });
  render(<Providers services={testServices()}><RouterProvider router={router} /></Providers>, { container: root });
  return router;
};

describe('details modal', () => {
  beforeEach(() => { root = document.createElement('div'); root.id = 'root'; document.body.append(root); });
  afterEach(() => root.remove());

  it('takes focus, traps Tab, makes the page inert and restores focus on Escape', async () => {
    const user = userEvent.setup();
    const router = open();
    const card = await screen.findByRole('button', { name: /^edge/ });
    await user.click(card);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveFocus();
    expect(root).toHaveAttribute('inert');
    expect(document.body.style.overflow).toBe('hidden');
    await within(dialog).findByText('Chapters');
    await user.tab({ shift: true });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    for (let i = 0; i < 45; i++) await user.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(card).toHaveFocus());
    expect(root).not.toHaveAttribute('inert');
    expect(document.body.style.overflow).toBe('');
    expect(router.state.location.search).toBe('');
  });
  it('opens from a link and closes with Back', async () => {
    const user = userEvent.setup();
    const router = open('/?title=silicon');
    expect(await screen.findByRole('dialog', { name: 'Silicon' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(screen.getByRole('button', { name: /^edge/ }));
    await screen.findByRole('dialog');
    await router.navigate(-1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
  it('explains a title the server will not show', async () => {
    open('/?title=succession');
    expect(await screen.findByText(/role does not include this title/)).toBeInTheDocument();
  });
  it('moves through a rail with arrow keys as one tab stop', async () => {
    const user = userEvent.setup();
    open();
    const cards = await screen.findAllByRole('button', { name: /^(silicon|edge|latency)/ });
    expect(cards.map((c) => c.tabIndex)).toEqual([0, -1, -1]);
    cards[0]!.focus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(cards[2]).toHaveFocus();
    await user.keyboard('{Home}');
    expect(cards[0]).toHaveFocus();
  });
});
