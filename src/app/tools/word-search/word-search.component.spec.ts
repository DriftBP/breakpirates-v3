import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';

import { BreadcrumbService } from '../../shared/services/breadcrumb/breadcrumb.service';
import { MockTranslateService } from '../../../test/services/mock.translate.service';
import WordSearchComponent from './word-search.component';

describe('WordSearchComponent', () => {
  let fixture: ComponentFixture<WordSearchComponent>;
  let component: WordSearchComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WordSearchComponent],
      providers: [
        { provide: BreadcrumbService, useValue: { setBreadcrumb: vi.fn() } },
        { provide: TranslateService, useClass: MockTranslateService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(WordSearchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows only the number of hidden labels, not their names', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('WORD_SEARCH.INTRO');
    expect(text).not.toMatch(/MOVINGSHADOW|REINFORCED|SUBURBANBASE/);
  });

  it('marks a found label when its first and last letters are selected', () => {
    findAndSelectAWord(component);

    expect(component.foundCount).toBe(1);
    expect(component.statusMessageKey).toBe('WORD_SEARCH.STATUS.FOUND');
    expect(component.statusMessageParams).toEqual({ found: 1, count: component.labelCount });
  });

  it('fits all 15 selected labels into the unchanged 19-by-19 grid', () => {
    for (let puzzle = 0; puzzle < 30; puzzle++) {
      expect((component as unknown as { activeLabels: string[] }).activeLabels).toHaveLength(15);
      expect(component.grid).toHaveLength(19);
      expect(component.grid.every(row => row.length === 19)).toBe(true);
      component.newPuzzle();
    }
  });

  it('reveals every answer and highlights the words only after giving up', () => {
    const activeLabels = [...(component as unknown as { activeLabels: string[] }).activeLabels];
    expect(fixture.nativeElement.textContent).not.toContain(activeLabels[0]);

    fixture.nativeElement.querySelector('.word-search__give-up').click();
    fixture.detectChanges();

    expect(component.revealedLabels).toEqual(activeLabels);
    expect(component.revealedPaths).toHaveLength(component.labelCount);
    const text = fixture.nativeElement.textContent as string;
    expect(activeLabels.filter(label => !text.includes(label))).toEqual([]);
    expect(component.foundCount).toBe(0);
    expect(component.gaveUp).toBe(true);
  });

  it('starts a clean puzzle when reset is selected', () => {
    const firstPuzzleLabels = [...(component as unknown as { activeLabels: string[] }).activeLabels];
    component.foundCount = 2;
    component.foundPaths = [[{ row: 0, column: 0 }]];
    component.selectLetter(0, 0);

    component.newPuzzle();

    expect(component.foundCount).toBe(0);
    expect(component.foundPaths).toHaveLength(0);
    expect(component.selectedPath).toHaveLength(0);
    expect(component.revealedLabels).toHaveLength(0);
    expect(component.gaveUp).toBe(false);
    expect((component as unknown as { activeLabels: string[] }).activeLabels).not.toEqual(firstPuzzleLabels);
  });
});

function findAndSelectAWord(component: WordSearchComponent): void {
  const grid = component.grid;
  const directions: [number, number][] = [
    [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]
  ];

  for (let row = 0; row < grid.length; row++) {
    for (let column = 0; column < grid[row].length; column++) {
      for (const direction of directions) {
        for (let distance = 1; distance < grid.length; distance++) {
          const endRow = row + direction[0] * distance;
          const endColumn = column + direction[1] * distance;
          if (!grid[endRow]?.[endColumn]) {
            break;
          }

          component.selectLetter(row, column);
          component.selectLetter(endRow, endColumn);
          if (component.foundCount > 0) {
            return;
          }
        }
      }
    }
  }

  throw new Error('No hidden label could be found in the generated puzzle.');
}
