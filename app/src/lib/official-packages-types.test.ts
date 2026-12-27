/** The daemon half of every official package type-checks: see the fixture. */
import { testPackageTypes } from './official-packages-types.fixture';

testPackageTypes('tsconfig.json');
