import { Link } from 'expo-router';
import { View } from 'react-native';

import { strings } from '@/strings';

export default function ProfileScreen() {
  return (
    <View>
      <Link href="/login" replace>
        {strings.profile.logOut}
      </Link>
    </View>
  );
}
