import { describe, expect, it } from 'vitest';
import { matchPath } from '../src/router';

describe('matchPath', () => {
  it('matches exact paths', () => {
    expect(matchPath('/log', '/log')).toEqual({});
    expect(matchPath('/log', '/mistakes')).toBeNull();
  });

  it('reads :params from the path', () => {
    expect(matchPath('/edit/:id', '/edit/abc-123')).toEqual({ id: 'abc-123' });
  });

  it('rejects an empty :param or a different length', () => {
    expect(matchPath('/edit/:id', '/edit/')).toBeNull();
    expect(matchPath('/edit/:id', '/edit')).toBeNull();
  });
});
