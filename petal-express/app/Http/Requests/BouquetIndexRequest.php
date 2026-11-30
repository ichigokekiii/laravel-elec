<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// query string rules for GET /api/bouquets (search, filter, sort, page)
class BouquetIndexRequest extends FormRequest
{
    // only these columns can be sorted, so nobody can sort by a hidden column
    public const SORT_COLUMNS = ['title', 'price', 'created_at'];

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $maxPriceRules = ['nullable', 'integer', 'digits_between:1,16'];

        // only compare when both prices are sent
        if ($this->filled('min_price')) {
            $maxPriceRules[] = 'gte:min_price';
        }

        return [
            'search' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'integer', 'exists:categories,id'],
            'min_price' => ['nullable', 'integer', 'digits_between:1,16'],
            'max_price' => $maxPriceRules,
            'sort_by' => ['nullable', Rule::in(self::SORT_COLUMNS)],
            'sort_order' => ['nullable', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', Rule::in(['6', '9', '10'])],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'search.max' => 'Keep the search under 100 characters.',
            'category.exists' => 'That category is not in the list.',
            'min_price.digits_between' => 'Use up to 16 digits, with no decimals.',
            'max_price.digits_between' => 'Use up to 16 digits, with no decimals.',
            'max_price.gte' => 'The highest price must be at least the lowest price.',
            'sort_by.in' => 'Sort by title, price, or date added.',
            'sort_order.in' => 'Sort order must be asc or desc.',
            'per_page.in' => 'Show 6, 9, or 10 bouquets per page.',
        ];
    }
}
