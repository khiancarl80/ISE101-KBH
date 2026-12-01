import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { useAnnouncements } from '@/services/AnnouncementContext';

type FormErrors = {
  title?: string;
  description?: string;
};

export default function SubmitAnnouncementScreen() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState('');
  const { submittedCount, recordSubmission } = useAnnouncements();

  useEffect(() => {
    console.log('Announcement form mounted');
    return () => {
      console.log('Announcement form unmounted');
    };
  }, []);

  const validate = () => {
    const nextErrors: FormErrors = {};
    if (!title.trim()) {
      nextErrors.title = 'Enter an announcement title.';
    }
    if (!description.trim()) {
      nextErrors.description = 'Enter a description.';
    } else if (description.trim().length < 10) {
      nextErrors.description = 'Use at least 10 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) {
      setMessage('Please correct the highlighted fields.');
      return;
    }

    recordSubmission();
    setMessage('Announcement draft submitted successfully.');
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setErrors({});
    setMessage('');
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    setMessage('');
    if (errors.title && value.trim()) {
      setErrors(current => ({ ...current, title: undefined }));
    }
  };

  const handleDescriptionChange = (value: string) => {
    setDescription(value);
    setMessage('');
    if (errors.description) {
      const trimmedDescription = value.trim();
      const descriptionError = !trimmedDescription
        ? 'Enter a description.'
        : trimmedDescription.length < 10
          ? 'Use at least 10 characters.'
          : undefined;
      setErrors(current => ({ ...current, description: descriptionError }));
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      <View style={styles.form}>
        <Text style={styles.title}>Submit an announcement</Text>
        <Text style={styles.subtitle}>
          Share an update with the Campus Connect community.
        </Text>

        <Text style={styles.label}>Announcement title</Text>
        <TextInput
          value={title}
          onChangeText={handleTitleChange}
          placeholder="e.g., Campus clean-up drive"
          accessibilityLabel="Announcement title"
          accessibilityHint={errors.title}
          style={[styles.input, errors.title ? styles.inputError : null]}
          returnKeyType="next"
        />
        {errors.title ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {errors.title}
          </Text>
        ) : null}

        <Text style={styles.label}>Details</Text>
        <TextInput
          value={description}
          onChangeText={handleDescriptionChange}
          placeholder="Describe the event and who should attend"
          multiline
          accessibilityLabel="Announcement details"
          accessibilityHint={errors.description}
          style={[
            styles.input,
            styles.descriptionInput,
            errors.description ? styles.inputError : null,
          ]}
          textAlignVertical="top"
        />
        {errors.description ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {errors.description}
          </Text>
        ) : null}

        <View style={styles.actions}>
          <ActionButton label="Submit announcement" onPress={handleSubmit} />
          <ActionButton label="Reset" onPress={handleReset} />
        </View>
        <Text accessibilityRole="status" style={styles.message}>
          {message}
        </Text>
        <Text accessibilityRole="status" style={styles.count}>
          Successful submissions: {submittedCount}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  container: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 40,
  },
  form: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    gap: 12,
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
    color: '#111111',
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    marginBottom: 8,
    color: '#526070',
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    color: '#222222',
    fontSize: 15,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#AAB6C5',
    borderRadius: 10,
    color: '#111111',
    fontSize: 16,
    backgroundColor: '#FFFFFF',
  },
  descriptionInput: {
    minHeight: 140,
  },
  inputError: {
    borderColor: '#B42318',
  },
  error: {
    color: '#B42318',
    fontSize: 14,
  },
  actions: {
    gap: 10,
    marginTop: 8,
  },
  message: {
    minHeight: 20,
    color: '#174A7E',
    fontSize: 15,
    fontWeight: '600',
  },
  count: {
    color: '#526070',
    fontSize: 15,
  },
});
