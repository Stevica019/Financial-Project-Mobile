import { activityPath, DEFAULT_FILTERS, exportQuery } from '../queries';

describe('activity lists', () => {
  it('reads all activity from the combined endpoint and an account from its history', () => {
    expect(activityPath({ kind: 'all' })).toBe('/activity');
    expect(activityPath({ kind: 'history', accountId: 7 })).toBe('/accounts/7/history');
  });

  it('exports exactly what the list shows', () => {
    const filters = { ...DEFAULT_FILTERS, type: 'transfer' as const, account_id: 3, search: '  rent ' };
    expect(exportQuery({ kind: 'all' }, filters)).toMatchObject({
      scope: 'history',
      history_account_id: undefined,
      type: 'transfer',
      account_id: 3,
      search: 'rent',
      sort: 'date',
      direction: 'desc',
    });
    expect(exportQuery({ kind: 'history', accountId: 7 }, DEFAULT_FILTERS)).toMatchObject({
      scope: 'history',
      history_account_id: 7,
    });
  });
});
