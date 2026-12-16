import { LightningElement, api } from 'lwc';
import search from '@salesforce/apex/RecordLookupController.search';

const DEBOUNCE_MS = 300;
const MIN_LENGTH = 2;

/**
 * A searchable lookup for any object, with keyboard support.
 * Fires "select" with { recordId, title } when a record is chosen,
 * and { recordId: null, title: null } when the selection is cleared.
 */
export default class RecordLookup extends LightningElement {
    @api objectApiName = 'Account';
    @api label = 'Search';
    @api placeholder = 'Type at least 2 characters…';
    @api iconName = 'standard:account';

    searchTerm = '';
    results = [];
    selected;
    activeIndex = -1;
    isSearching = false;
    error;
    timer;

    get showResults() {
        return !this.selected && this.searchTerm.length >= MIN_LENGTH && !this.isSearching;
    }

    get hasResults() {
        return this.results.length > 0;
    }

    get comboboxClass() {
        return 'slds-combobox slds-dropdown-trigger slds-dropdown-trigger_click' + (this.showResults ? ' slds-is-open' : '');
    }

    get ariaExpanded() {
        return this.showResults ? 'true' : 'false';
    }

    get activeDescendant() {
        return this.activeIndex >= 0 ? `option-${this.activeIndex}` : null;
    }

    get options() {
        return this.results.map((result, index) => ({
            ...result,
            optionId: `option-${index}`,
            className:
                'slds-media slds-listbox__option slds-listbox__option_entity' +
                (index === this.activeIndex ? ' slds-has-focus' : ''),
            selected: index === this.activeIndex ? 'true' : 'false'
        }));
    }

    handleInput(event) {
        this.searchTerm = event.target.value || '';
        this.activeIndex = -1;
        clearTimeout(this.timer);
        if (this.searchTerm.length < MIN_LENGTH) {
            this.results = [];
            return;
        }
        // Wait until the user stops typing before calling the server.
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        this.timer = setTimeout(() => this.runSearch(), DEBOUNCE_MS);
    }

    async runSearch() {
        this.isSearching = true;
        this.error = undefined;
        try {
            this.results = await search({ objectApiName: this.objectApiName, searchTerm: this.searchTerm });
        } catch (e) {
            this.results = [];
            this.error = (e && e.body && e.body.message) || 'Search failed.';
        } finally {
            this.isSearching = false;
        }
    }

    handleKeyDown(event) {
        if (!this.showResults || !this.hasResults) {
            return;
        }
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.activeIndex = (this.activeIndex + 1) % this.results.length;
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            this.activeIndex = this.activeIndex <= 0 ? this.results.length - 1 : this.activeIndex - 1;
        } else if (event.key === 'Enter' && this.activeIndex >= 0) {
            event.preventDefault();
            this.select(this.results[this.activeIndex]);
        } else if (event.key === 'Escape') {
            this.results = [];
            this.searchTerm = '';
        }
    }

    handleOptionClick(event) {
        const id = event.currentTarget.dataset.id;
        this.select(this.results.find((result) => result.id === id));
    }

    handleClear() {
        this.selected = undefined;
        this.searchTerm = '';
        this.results = [];
        this.dispatchEvent(new CustomEvent('select', { detail: { recordId: null, title: null } }));
    }

    select(result) {
        if (!result) {
            return;
        }
        this.selected = result;
        this.results = [];
        this.dispatchEvent(new CustomEvent('select', { detail: { recordId: result.id, title: result.title } }));
    }

    disconnectedCallback() {
        clearTimeout(this.timer);
    }
}
