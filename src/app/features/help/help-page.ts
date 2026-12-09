import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Accordion } from '../../shared/accordion/accordion';
import { PageHeader } from '../../shared/page-header/page-header';

@Component({
  imports: [Accordion, PageHeader, RouterLink],
  selector: 'app-help-page',
  templateUrl: './help-page.html',
})
export class HelpPage {
  protected readonly questions = [
    {
      question: 'Why can I not see a workspace or an action?',
      answer: 'Your active role determines which workspaces you can read and whether you can create, update, or delete records. Ask someone who manages roles and permissions to review your access. A role needs Read permission for a workspace before it can have the other actions.',
    },
    {
      question: 'Why can I not delete a record?',
      answer: 'Another record may reference it. The confirmation lists the references; update or remove those references first, then try again. Your role also needs Delete permission.',
    },
    {
      question: 'Why are no records showing in my table?',
      answer: 'Check the search box and open Filters to review or clear active filters. Search and column filters work together across the whole workspace. Also check that your role has Read access.',
    },
    {
      question: 'Where are my changes stored? Do they sync?',
      answer: 'The default demo stores records in this browser’s local storage and keeps them across reloads. Settings are stored separately for each employee in the same browser. Neither syncs to another browser or device; clearing browser storage can remove them.',
    },
    {
      question: 'How do I reset a forgotten password?',
      answer: 'Sign out and select Forgot password? on the sign-in screen. Enter your employee email, then use the code shown on screen to set and confirm a new password. No email is sent in this demo.',
    },
    {
      question: 'Why did my recovery code stop working?',
      answer: 'Codes are single-use, expire after 15 minutes, and allow up to five attempts. Request a new code from the recovery screen and try again.',
    },
    {
      question: 'Why is a linked record unavailable in a form?',
      answer: 'The necessary record may not exist yet or may be inactive. Create or update the referenced record in its own workspace first, if your role allows it, then return to the form.',
    },
    {
      question: 'Why does a hybrid strain fail validation?',
      answer: 'A hybrid requires both Sativa and Indica percentages between 0 and 100, and the two values must add up to 100%.',
    },
    {
      question: 'Does CREST submit information to New Jersey regulators?',
      answer: 'No. This is a local demonstration, not a regulatory integration or production system. It does not submit events to the New Jersey Cannabis Regulatory Commission; verify current requirements independently before operational use.',
    },
  ] as const;
}
