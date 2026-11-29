// @vitest-environment jsdom
import React from 'react';
import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, fireEvent, render, screen, within} from '@testing-library/react';
import {museumCatalog, museumRooms, museumTotal} from '../app/data/museumClassification';
import {dialupBbsExhibits, dialupBbsHref, dialupBbsRoom} from '../app/data/dialupBbsExhibits';
import {historicalMotionCollections, historicalCollectionSummary, resolveHistoricalMotionCollections} from '../app/data/historicalMotionCollections';
import MuseumNavigation from '../app/components/MuseumNavigation';

afterEach(cleanup);
describe('historical cross-collections / Issue #90', () => {
  it('preserves 298 unique exhibits and 13 existing rooms', () => {
    expect(museumCatalog).toHaveLength(298);
    expect(museumTotal).toBe(298);
    expect(museumRooms).toHaveLength(13);
    expect(new Set(museumCatalog.map(e => e.key)).size).toBe(298);
  });
  it('links only to existing historical records and does not count appearances as objects', () => {
    const groups = resolveHistoricalMotionCollections();
    const summary = historicalCollectionSummary();
    expect(summary).toEqual({collections:3, placements:25, distinctWorks:23});
    expect(historicalMotionCollections).toHaveLength(3);
    const allKeys = groups.flatMap(g => g.exhibits.map(e => e.key));
    expect(allKeys.filter(k => k === 'ms-dos-pc-command-line:text-progress')).toHaveLength(2);
    for (const group of groups) {
      expect(new Set(group.exhibits.map(e => e.key)).size).toBe(group.exhibits.length);
      for (const placement of group.exhibits) {
        expect(placement.record.categories).toContain('historical');
        expect(placement.provenance).toBe('not-reviewed');
      }
    }
  });
  it('classifies each BBS work once and keeps its existing route and source references', () => {
    const groups = resolveHistoricalMotionCollections();
    const ids = groups.map(group => group.exhibits.map(entry => entry.record.originalId).filter(id => /^bbs-\d+$/.test(id)));
    expect(ids).toEqual([
      ['bbs-03','bbs-04','bbs-05','bbs-06','bbs-07','bbs-08'],
      ['bbs-09','bbs-10','bbs-11','bbs-12','bbs-14'],
      ['bbs-13'],
    ]);
    const placements = groups.flatMap(group => group.exhibits);
    for (const work of dialupBbsExhibits) {
      const matches = placements.filter(entry => entry.key === `${dialupBbsRoom}:${work.id}`);
      expect(matches).toHaveLength(1);
      expect(matches[0].record.href).toBe(dialupBbsHref(work.id));
      expect(matches[0].sources).toEqual(work.sourceIds);
    }
  });
  it('rejects missing and nonhistorical placements', () => {
    const cloned = museumCatalog.filter(e => e.key !== 'ms-dos-pc-command-line:text-progress');
    expect(() => resolveHistoricalMotionCollections(cloned)).toThrow('Unknown museum record');
    const modernized = museumCatalog.map(e => e.key === 'ms-dos-pc-command-line:text-progress' ? {...e, categories:['modern' as const]} : e);
    expect(() => resolveHistoricalMotionCollections(modernized)).toThrow('Non-historical reference');
  });
  it('renders cross-room links while leaving modern-only navigation free of historical shelves', () => {
    render(<MuseumNavigation />);
    const shelf = screen.getByRole('region', {name:'歴史の動き・横断コレクション'});
    expect(within(shelf).getAllByRole('link', {name:'文字プログレスバー'})).toHaveLength(2);
    expect(within(shelf).getByText('25掲載 / 23固有作品')).toBeTruthy();
    for (const work of dialupBbsExhibits) {
      expect(within(shelf).getByRole('link', {name:work.title}).getAttribute('href')).toBe(dialupBbsHref(work.id));
    }
    expect(screen.getByRole('link', {name:'BBS作品を選ぶ'}).getAttribute('href')).toBe('./dialup-bbs/index.html');
    fireEvent.click(screen.getByRole('button', {name:/Modern Motion/}));
    expect(screen.queryByRole('region', {name:'歴史の動き・横断コレクション'})).toBeNull();
    fireEvent.click(screen.getByRole('button', {name:/Historical Motion/}));
    expect(screen.getByRole('region', {name:'歴史の動き・横断コレクション'})).toBeTruthy();
  });
});
