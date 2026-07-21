// Enhanced Searchable Dropdown Functionality
class SearchableDropdown {
    constructor() {
        this.init();
    }

    init() {
        console.log('🔍 Initializing searchable dropdowns...');
        
        // Wait a bit for DOM to be fully ready
        setTimeout(() => {
            this.initializeExistingDropdowns();
            this.makeLargeDropdownsSearchable();
            this.setupMutationObserver();
        }, 500);
    }

    initializeExistingDropdowns() {
        const searchInputs = document.querySelectorAll('.dropdown-search');
        
        searchInputs.forEach(input => {
            this.setupSearchInput(input);
        });
    }

    setupSearchInput(input) {
        const targetSelectId = input.getAttribute('data-target');
        const targetSelect = document.getElementById(targetSelectId);
        
        if (!targetSelect) {
            console.warn(`Target select not found: ${targetSelectId}`);
            return;
        }

        // Input event for filtering
        input.addEventListener('input', (e) => {
            this.filterDropdownOptions(targetSelect, e.target.value);
        });

        // Clear filter when input loses focus
        input.addEventListener('blur', () => {
            setTimeout(() => {
                this.clearDropdownFilter(targetSelect);
                input.value = '';
            }, 300);
        });

        // Prevent input from interfering with dropdown
        input.addEventListener('mousedown', (e) => {
            e.stopPropagation();
        });

        // Ensure dropdown opens when clicking search input
        input.addEventListener('click', (e) => {
            e.stopPropagation();
            if (targetSelect.options.length > 0) {
                targetSelect.focus();
            }
        });

        console.log(`✅ Searchable dropdown initialized for: ${targetSelectId}`);
    }

    filterDropdownOptions(selectElement, searchTerm) {
        const options = Array.from(selectElement.options);
        const searchLower = searchTerm.toLowerCase().trim();
        
        let hasVisibleOptions = false;

        options.forEach(option => {
            const text = option.textContent.toLowerCase();
            
            if (searchTerm === '' || text.includes(searchLower)) {
                option.style.display = '';
                option.classList.remove('dropdown-option-highlight');
                
                // Highlight matching text
                if (searchTerm !== '' && text.includes(searchLower)) {
                    option.classList.add('dropdown-option-highlight');
                }
                
                if (option.value !== '') {
                    hasVisibleOptions = true;
                }
            } else {
                option.style.display = 'none';
            }
        });

        // If no options match, show a message
        if (!hasVisibleOptions && searchTerm !== '') {
            this.showNoResultsMessage(selectElement, searchTerm);
        } else {
            this.removeNoResultsMessage(selectElement);
        }
    }

    showNoResultsMessage(selectElement, searchTerm) {
        this.removeNoResultsMessage(selectElement);
        
        const noResultsOption = document.createElement('option');
        noResultsOption.value = '';
        noResultsOption.textContent = `No results found for "${searchTerm}"`;
        noResultsOption.disabled = true;
        noResultsOption.style.display = '';
        noResultsOption.style.fontStyle = 'italic';
        noResultsOption.style.color = '#999';
        
        selectElement.appendChild(noResultsOption);
    }

    removeNoResultsMessage(selectElement) {
        const existingMessage = selectElement.querySelector('option[disabled][style*="italic"]');
        if (existingMessage) {
            existingMessage.remove();
        }
    }

    clearDropdownFilter(selectElement) {
        const options = selectElement.options;
        
        for (let i = 0; i < options.length; i++) {
            options[i].style.display = '';
            options[i].classList.remove('dropdown-option-highlight');
        }
        
        this.removeNoResultsMessage(selectElement);
    }

    makeLargeDropdownsSearchable() {
        const allSelects = document.querySelectorAll('select');
        const excludedSelects = ['enrollment-semester', 'mark-semester']; // Small dropdowns to exclude
        
        allSelects.forEach(select => {
            // Skip if already has search or is in excluded list
            if (select.closest('.searchable-dropdown') || excludedSelects.includes(select.id)) {
                return;
            }
            
            // Add search for dropdowns with many options or specific ones
            if (select.options.length > 8 || this.shouldHaveSearch(select.id)) {
                this.wrapWithSearch(select);
            }
        });
    }

    shouldHaveSearch(selectId) {
        const searchableIds = [
            'student-programme', 'module-programme', 'enrollment-student',
            'enrollment-module', 'mark-enrollment', 'report-student', 
            'report-semester'
        ];
        return searchableIds.includes(selectId);
    }

    wrapWithSearch(selectElement) {
        const wrapper = document.createElement('div');
        wrapper.className = 'searchable-dropdown';
        
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'dropdown-search';
        searchInput.placeholder = this.getPlaceholderText(selectElement);
        searchInput.setAttribute('data-target', selectElement.id);
        
        // Wrap the select element
        selectElement.parentNode.insertBefore(wrapper, selectElement);
        wrapper.appendChild(searchInput);
        wrapper.appendChild(selectElement);
        
        // Initialize search functionality
        this.setupSearchInput(searchInput);
        
        console.log(`✅ Added search to dropdown: ${selectElement.id}`);
    }

    getPlaceholderText(selectElement) {
        const placeholders = {
            'student-programme': 'Search programmes...',
            'module-programme': 'Search programmes...',
            'enrollment-student': 'Search students...',
            'enrollment-module': 'Search modules...',
            'mark-enrollment': 'Search enrollments...',
            'report-student': 'Search students...',
            'report-semester': 'Search semesters...'
        };
        
        return placeholders[selectElement.id] || 'Search options...';
    }

    setupMutationObserver() {
        // Watch for dynamically added dropdowns
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === 1) { // Element node
                        // Check for new dropdowns that need search
                        const newSelects = node.querySelectorAll ? node.querySelectorAll('select') : [];
                        newSelects.forEach(select => {
                            if (!select.closest('.searchable-dropdown') && this.shouldHaveSearch(select.id)) {
                                setTimeout(() => this.wrapWithSearch(select), 100);
                            }
                        });
                        
                        // Check for new search inputs
                        const newSearchInputs = node.querySelectorAll ? node.querySelectorAll('.dropdown-search') : [];
                        newSearchInputs.forEach(input => {
                            this.setupSearchInput(input);
                        });
                    }
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // Public method to refresh searchable dropdowns
    refresh() {
        this.initializeExistingDropdowns();
        this.makeLargeDropdownsSearchable();
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    window.searchableDropdowns = new SearchableDropdown();
});

// Public API
window.addSearchToDropdown = function(selectId, placeholder) {
    const select = document.getElementById(selectId);
    if (select && !select.closest('.searchable-dropdown')) {
        const searchableDropdowns = new SearchableDropdown();
        searchableDropdowns.wrapWithSearch(select);
    }
};

window.refreshSearchableDropdowns = function() {
    if (window.searchableDropdowns) {
        window.searchableDropdowns.refresh();
    }
};