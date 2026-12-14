import tseslint from 'typescript-eslint'
import prettierRecommended from 'eslint-plugin-prettier/recommended'

export default tseslint.config(
	{
		ignores: ['legacy/**', 'node_modules/**', 'coverage/**', 'dist/**'],
	},
	{
		files: ['**/*.ts'],
		extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
		linterOptions: {
			reportUnusedDisableDirectives: 'error',
		},
		rules: {
			eqeqeq: 'error',
			'no-eval': 'error',
			'no-implied-eval': 'error',
			'no-template-curly-in-string': 'error',
			'no-unreachable': 'error',
			'no-unsafe-finally': 'error',
			'no-undef-init': 'error',
			'no-use-before-define': ['error', { functions: false, classes: true, variables: true }],
			'@typescript-eslint/no-shadow': 'error',
			'@typescript-eslint/no-unused-vars': [
				'error',
				{
					argsIgnorePattern: '^_',
					varsIgnorePattern: '^_',
					caughtErrorsIgnorePattern: '^_',
				},
			],
			curly: ['error', 'all'],
			'no-else-return': 'error',
			'no-lonely-if': 'error',
			'no-useless-return': 'error',
			'prefer-const': 'error',
			'no-var': 'error',
			'object-shorthand': ['error', 'always'],
			'prefer-template': 'error',
			'@typescript-eslint/consistent-type-definitions': ['error', 'type'],
			'@typescript-eslint/consistent-type-imports': 'error',
			'@typescript-eslint/explicit-module-boundary-types': 'error',
			'@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
			'no-restricted-syntax': [
				'error',
				{
					selector: 'ExportDefaultDeclaration',
					message: 'Les exports par défaut sont interdits : utilise un export nommé.',
				},
				{
					selector: 'TSEnumDeclaration',
					message: 'Les enums sont interdits : utilise un objet `as const`.',
				},
			],
		},
	},
	{
		files: ['**/*.spec.ts'],
		rules: {
			// describe() et test() renvoient des promesses que node:test gère lui-même.
			'@typescript-eslint/no-floating-promises': 'off',
		},
	},
	{
		files: ['eslint.config.js'],
		extends: [tseslint.configs.disableTypeChecked],
	},
	prettierRecommended,
)
