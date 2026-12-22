import { Component, OnInit, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { BreadcrumbConfigItem } from '../../shared/breadcrumb/breadcrumb-config-item';
import { toolsConfigInactive } from '../../shared/breadcrumb/breadcrumb-config';
import { BreadcrumbService } from '../../shared/services/breadcrumb/breadcrumb.service';

interface Coordinate {
  row: number;
  column: number;
}

interface Direction {
  row: number;
  column: number;
}

const LABEL_LIBRARY = [
  'MOVINGSHADOW', 'REINFORCED', 'SUBURBANBASE', 'KNITEFORCE', 'FORMATION',
  'IMPACT', 'LUCKYSPIN', 'RUFFGUIDANCE', 'GANJA', 'CONGONATTY',
  'TROUBLEONVINYL', 'BASEMENT', 'METALHEADZ', 'VRECORDINGS', 'RAM',
  'GOODLOOKING', 'FULLCYCLE', 'DOPEDRAGON', 'JUNGLEMANIA', 'STRICTLYUNDERGROUND',
  'KEMET', 'JOKER', 'SPLASH', 'LABELLO', 'WHITEHOUSE',
  'IBIZA', 'DEEJAY', 'THIRDPARTY', 'HECTIC', 'DZONE',
  'RABBITCITY', 'PRODUCTIONHOUSE', 'KICKIN', 'RISINGHIGH', 'BOOGIETIMES',
  'SLAMMINVINYL', 'STRICTLYHARDCORE', 'BACK2BASICS', 'RUDEBOY', 'URBANSHAKEDOWN',
  'SOUR', 'FRESHKUTT', 'BRAIN', 'VINYLSOLUTION', 'SOAPBAR',
  'HOMEGROWN', 'NEWDAWN', 'TOMANDJERRY', 'CREATIVEWAX', 'THIRTYONERECORDS',
  'EMOTIF', 'TIMELESS', 'JUICE', 'PROTOTYPE', 'NOUTURN',
  'INTA', 'DANCEBASS', 'BLACKVINYL', 'BIZZYB', 'DREAD',
  'VIBEALITE', 'FPROJECT', 'CRASH', 'REACT', 'EDGE',
  'XL', 'HARDLEADERS', 'JUSTANOTHERLABEL', 'PLANETEARTH', 'RUGGEDVINYL',
  'SHOCKWAVE', 'WARP', 'NETWORK', 'UNIQUE3', 'SHUTUPANDDANCE',
  'RHYTHMSECTION', 'PURESILK', 'RENK', 'FFRR', 'SUNSHINE',
  'HEARTBEAT', 'GOMENTAL', 'STOMPINCHOONZ', 'DEEPJUNGLE', 'IDT',
  'MOTIVE', 'QUOSH', 'EVOLUTION', 'FUSION', 'NEXTGENERATION',
  'ESSENTIALPLATINUM', 'BLATANTBEATS', 'DEEPBLUE', 'RUFNEK', 'TIDYTRAX',
  'MOKUM', 'ROTTERDAM', 'FORZE', 'INDUSTRIALSTRENGTH', 'BLOODYFIST'
];
const PUZZLE_LABEL_COUNT = 15;
const PREVIOUS_PUZZLE_KEY = 'breakpirates-word-search-labels';

const DIRECTIONS: Direction[] = [
  { row: -1, column: -1 },
  { row: -1, column: 0 },
  { row: -1, column: 1 },
  { row: 0, column: -1 },
  { row: 0, column: 1 },
  { row: 1, column: -1 },
  { row: 1, column: 0 },
  { row: 1, column: 1 }
];

const GRID_SIZE = 19;

@Component({
  selector: 'bp-word-search',
  templateUrl: './word-search.component.html',
  styleUrls: ['./word-search.component.scss'],
  imports: [TranslatePipe]
})
export default class WordSearchComponent implements OnInit {
  private readonly breadcrumbService = inject(BreadcrumbService);
  private readonly breadcrumbConfig: BreadcrumbConfigItem[] = [
    toolsConfigInactive,
    { name: 'WORD_SEARCH.TITLE', isActive: true }
  ];

  readonly labelCount = PUZZLE_LABEL_COUNT;
  grid: string[][] = [];
  foundCount = 0;
  statusMessageKey = 'WORD_SEARCH.STATUS.SELECT_START';
  statusMessageParams: Record<string, string | number> = {};
  selectedPath: Coordinate[] = [];
  foundPaths: Coordinate[][] = [];
  revealedPaths: Coordinate[][] = [];
  revealedLabels: string[] = [];
  gaveUp = false;
  private activeLabels: string[] = [];
  private placedPaths: Coordinate[][] = [];
  private selectedStart: Coordinate | null = null;
  private readonly foundLabels = new Set<string>();

  ngOnInit(): void {
    this.breadcrumbService.setBreadcrumb(this.breadcrumbConfig);
    this.newPuzzle();
  }

  selectLetter(row: number, column: number): void {
    if (this.gaveUp) {
      return;
    }

    const coordinate = { row, column };
    if (!this.selectedStart) {
      this.selectedStart = coordinate;
      this.selectedPath = [coordinate];
      this.setStatus('WORD_SEARCH.STATUS.SELECT_END');
      return;
    }

    const path = this.getStraightPath(this.selectedStart, coordinate);
    if (!path) {
      this.setStatus('WORD_SEARCH.STATUS.STRAIGHT_LINE');
      return;
    }

    const selection = path.map(({ row: pathRow, column: pathColumn }) => this.grid[pathRow][pathColumn]).join('');
    const label = this.activeLabels.find(candidate => candidate === selection || candidate === [...selection].reverse().join(''));
    if (!label) {
      this.selectedStart = null;
      this.selectedPath = [];
      this.setStatus('WORD_SEARCH.STATUS.NOT_FOUND');
      return;
    }

    if (this.foundLabels.has(label)) {
      this.selectedStart = null;
      this.selectedPath = [];
      this.setStatus('WORD_SEARCH.STATUS.ALREADY_FOUND');
      return;
    }

    this.foundLabels.add(label);
    this.foundPaths.push(path);
    this.foundCount = this.foundLabels.size;
    this.selectedStart = null;
    this.selectedPath = [];
    this.setStatus(
      this.foundCount === this.labelCount ? 'WORD_SEARCH.STATUS.ALL_FOUND' : 'WORD_SEARCH.STATUS.FOUND',
      { found: this.foundCount, count: this.labelCount }
    );
  }

  isSelected(row: number, column: number): boolean {
    return this.selectedPath.some(coordinate => coordinate.row === row && coordinate.column === column);
  }

  isFound(row: number, column: number): boolean {
    return [...this.foundPaths, ...this.revealedPaths].some(path =>
      path.some(coordinate => coordinate.row === row && coordinate.column === column)
    );
  }

  giveUp(): void {
    this.gaveUp = true;
    this.revealedPaths = this.placedPaths.map(path => [...path]);
    this.revealedLabels = [...this.activeLabels];
    this.selectedStart = null;
    this.selectedPath = [];
    this.setStatus('WORD_SEARCH.STATUS.REVEALED', { count: this.labelCount });
  }

  newPuzzle(): void {
    this.grid = this.createGrid();
    this.foundLabels.clear();
    this.foundCount = 0;
    this.foundPaths = [];
    this.revealedPaths = [];
    this.revealedLabels = [];
    this.gaveUp = false;
    this.selectedStart = null;
    this.selectedPath = [];
    this.setStatus('WORD_SEARCH.STATUS.SELECT_START');
  }

  private setStatus(key: string, params: Record<string, string | number> = {}): void {
    this.statusMessageKey = key;
    this.statusMessageParams = params;
  }

  private createGrid(): string[][] {
    const grid = Array.from({ length: GRID_SIZE }, () => Array<string>(GRID_SIZE).fill(''));
    this.placedPaths = [];
    const shuffledLabels = this.shuffle([...LABEL_LIBRARY]);
    this.activeLabels = shuffledLabels.slice(0, this.labelCount);
    const previousPuzzle = sessionStorage.getItem(PREVIOUS_PUZZLE_KEY);
    if (this.getPuzzleKey(this.activeLabels) === previousPuzzle) {
      this.activeLabels[0] = shuffledLabels[this.labelCount];
    }
    sessionStorage.setItem(PREVIOUS_PUZZLE_KEY, this.getPuzzleKey(this.activeLabels));
    const labelsByLength = [...this.activeLabels].sort((first, second) => second.length - first.length);

    for (const label of labelsByLength) {
      let placed = false;
      const directions = this.shuffle([...DIRECTIONS]);

      for (let attempt = 0; attempt < 1000 && !placed; attempt++) {
        const direction = directions[attempt % directions.length];
        const start = {
          row: Math.floor(Math.random() * GRID_SIZE),
          column: Math.floor(Math.random() * GRID_SIZE)
        };
        const endRow = start.row + direction.row * (label.length - 1);
        const endColumn = start.column + direction.column * (label.length - 1);
        if (endRow < 0 || endRow >= GRID_SIZE || endColumn < 0 || endColumn >= GRID_SIZE) {
          continue;
        }

        const path = this.getStraightPath(start, { row: endRow, column: endColumn });
        if (!path?.every(({ row, column }, index) => !grid[row][column] || grid[row][column] === label[index])) {
          continue;
        }

        path.forEach(({ row, column }, index) => grid[row][column] = label[index]);
        this.placedPaths.push(path);
        placed = true;
      }

      if (!placed) {
        throw new Error(`Unable to place a word-search label of length ${label.length}.`);
      }
    }

    return grid.map(row => row.map(letter => letter || String.fromCharCode(65 + Math.floor(Math.random() * 26))));
  }

  private getStraightPath(start: Coordinate, end: Coordinate): Coordinate[] | null {
    const rowDelta = end.row - start.row;
    const columnDelta = end.column - start.column;
    const distance = Math.max(Math.abs(rowDelta), Math.abs(columnDelta));
    if (distance === 0 || (rowDelta !== 0 && columnDelta !== 0 && Math.abs(rowDelta) !== Math.abs(columnDelta))) {
      return null;
    }

    const rowStep = Math.sign(rowDelta);
    const columnStep = Math.sign(columnDelta);
    return Array.from({ length: distance + 1 }, (_, index) => ({
      row: start.row + rowStep * index,
      column: start.column + columnStep * index
    }));
  }

  private shuffle<T>(items: T[]): T[] {
    for (let index = items.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
    }
    return items;
  }

  private getPuzzleKey(labels: string[]): string {
    return [...labels].sort().join(',');
  }
}
