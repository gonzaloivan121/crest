import { Component, computed, signal } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { Accordion } from '../../../../shared/components/accordion/accordion';
import { PageHeader } from '../../../../shared/components/page-header/page-header';

interface HelpSearchResult {
  readonly title: string;
  readonly excerpt: string;
  readonly target: string;
}

function highlightMatches(
  text: string,
  query: string,
): readonly { text: string; match: boolean }[] {
  if (!query) return [{ text, match: false }];

  const normalizedText = text.toLocaleLowerCase();
  const parts: { text: string; match: boolean }[] = [];
  let start = 0;
  let index = normalizedText.indexOf(query);
  while (index !== -1) {
    if (index > start) parts.push({ text: text.slice(start, index), match: false });
    parts.push({ text: text.slice(index, index + query.length), match: true });
    start = index + query.length;
    index = normalizedText.indexOf(query, start);
  }
  if (start < text.length) parts.push({ text: text.slice(start), match: false });
  return parts;
}

@Component({
  imports: [Accordion, PageHeader, RouterLink, RouterLinkActive, NgIcon],
  selector: 'app-help-page',
  templateUrl: './help-page.html',
})
export class HelpPage {
  protected readonly topicLinkMatchOptions: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'exact',
  };
  protected readonly searchQuery = signal('');
  protected readonly searchResults = signal<readonly HelpSearchResult[]>([]);
  protected readonly highlightedResults = computed(() => {
    const query = this.searchQuery().trim().toLocaleLowerCase();
    return this.searchResults().map((result) => ({
      ...result,
      titleParts: highlightMatches(result.title, query),
      excerptParts: highlightMatches(result.excerpt, query),
    }));
  });
  protected readonly questions = [
    {
      question: 'Why can I not see a workspace or an action?',
      answer:
        'Your active role determines which workspaces you can read and whether you can create, update, or delete records. Ask someone who manages roles and permissions to review your access. A role needs Read permission for a workspace before it can have the other actions.',
    },
    {
      question: 'Why can I not delete a record?',
      answer:
        'Another record may reference it. The confirmation lists the references; update or remove those references first, then try again. Your role also needs Delete permission.',
    },
    {
      question: 'Why are no records showing in my table?',
      answer:
        'Check the search box and open Filters to review or clear active filters. Search and column filters work together across the whole workspace. Also check that your role has Read access.',
    },
    {
      question: 'Where are my changes stored? Do they sync?',
      answer:
        'The default demo stores records in this browser’s local storage and keeps them across reloads. Settings are stored separately for each employee in the same browser. Neither syncs to another browser or device; clearing browser storage can remove them.',
    },
    {
      question: 'How do I reset a forgotten password?',
      answer:
        'Sign out and select Forgot password? on the sign-in screen. Enter your employee email, then use the code shown on screen to set and confirm a new password. No email is sent in this demo.',
    },
    {
      question: 'Why did my recovery code stop working?',
      answer:
        'Codes are single-use, expire after 15 minutes, and allow up to five attempts. Request a new code from the recovery screen and try again.',
    },
    {
      question: 'Why is a linked record unavailable in a form?',
      answer:
        'The necessary record may not exist yet or may be inactive. Create or update the referenced record in its own workspace first, if your role allows it, then return to the form.',
    },
    {
      question: 'Why does a hybrid strain fail validation?',
      answer:
        'A hybrid requires both Sativa and Indica percentages between 0 and 100, and the two values must add up to 100%.',
    },
    {
      question: 'Does CREST submit information to New Jersey regulators?',
      answer:
        'No. This is a local demonstration, not a regulatory integration or production system. It does not submit events to the New Jersey Cannabis Regulatory Commission; verify current requirements independently before operational use.',
    },
  ] as const;

  protected readonly filteredQuestions = computed(() => {
    const query = this.searchQuery().trim().toLocaleLowerCase();
    if (!query) {
      return this.questions;
    }
    return this.questions.filter(
      (item) =>
        item.question.toLocaleLowerCase().includes(query) ||
        item.answer.toLocaleLowerCase().includes(query),
    );
  });

  protected updateSearch(event: Event, helpContent: HTMLElement): void {
    const query = (event.target as HTMLInputElement).value;
    this.searchQuery.set(query);
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) {
      this.searchResults.set([]);
      return;
    }

    const guideResults = Array.from(
      helpContent.querySelectorAll<HTMLElement>('[data-help-searchable]'),
    )
      .map((element) => {
        const text = (element.textContent ?? '').replace(/\s+/g, ' ').trim();
        const matchIndex = text.toLocaleLowerCase().indexOf(normalizedQuery);
        if (matchIndex === -1) {
          return null;
        }

        const title =
          element.querySelector('h2, h3, dt, summary')?.textContent?.trim() ?? 'Help topic';
        const start = Math.max(0, matchIndex - 55);
        const end = Math.min(text.length, matchIndex + normalizedQuery.length + 100);
        const excerpt = `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
        return { title, excerpt, target: element.id || 'faq-title' };
      })
      .filter((result): result is HelpSearchResult => result !== null);
    const faqResults = this.questions
      .filter(
        (item) =>
          item.question.toLocaleLowerCase().includes(normalizedQuery) ||
          item.answer.toLocaleLowerCase().includes(normalizedQuery),
      )
      .map((item) => ({
        title: item.question,
        excerpt: item.answer,
        target: 'faq-title',
      }));
    this.searchResults.set([...guideResults, ...faqResults]);
  }

  protected clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set([]);
  }
}
