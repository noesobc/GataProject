import { Link } from 'expo-router';
import { View } from 'react-native';

import { strings } from '@/strings';

export default function LoginScreen() {
  return (
    <View>
      <Link href="/" replace>
        {strings.login.submit}
      </Link>
    </View>
  );
}
