import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import styles from './landing.module.css';

export function LandingPage() {
  return (
    <VStack as="main" className={styles.landing} gap={0}>
      <HStack as="header" className={styles.header} hAlign="between" vAlign="center">
        <Link href="/" color="primary" weight="semibold" isStandalone className={styles.brand}>
          <Text as="span" className={styles.brandMark} aria-hidden="true">
            1
          </Text>
          <Text as="span">One Last Note</Text>
        </Link>
        <Button href="/login" label="Sign in" variant="ghost" />
      </HStack>

      <Grid className={styles.hero} columns={{ minWidth: 320, max: 2 }} gap={8} align="center">
        <VStack className={`${styles.copy} ${styles.enter}`} gap={5}>
          <HStack className={styles.eyebrow} gap={2} vAlign="center">
            <Icon icon="clock" color="accent" size="sm" />
            <Text type="label" color="accent">
              A home for unfinished thoughts
            </Text>
          </HStack>

          <Heading level={1} type="display-1" textWrap="balance" className={styles.heading}>
            A quiet place for what you are{' '}
            <Text as="span" type="inherit" className={styles.emphasis}>
              still thinking about.
            </Text>
          </Heading>

          <Text as="p" type="large" color="secondary" textWrap="pretty" className={styles.lede}>
            Keep notes, sources, and the conversations around them together. Return when the next
            thought arrives.
          </Text>

          <HStack gap={3} wrap="wrap" vAlign="center">
            <Button
              href="/login"
              label="Open your workspace"
              variant="primary"
              size="lg"
              className={styles.primaryAction}
              endContent={<Icon icon="chevronRight" />}
            />
            <Text type="supporting" color="secondary">
              Pick up where you left off.
            </Text>
          </HStack>
        </VStack>

        <VStack className={styles.scene} gap={0} aria-label="A note with a connected comment">
          <Card className={styles.noteCard} elevation="low">
            <VStack gap={4}>
              <HStack hAlign="between" vAlign="center">
                <HStack gap={2} vAlign="center">
                  <Icon icon="viewColumns" color="accent" size="sm" />
                  <Text type="label" color="secondary">
                    FIELD NOTES
                  </Text>
                </HStack>
                <Icon icon="moreHorizontal" color="secondary" size="sm" />
              </HStack>

              <Heading level={2} textWrap="balance">
                Ideas worth returning to
              </Heading>

              <VStack gap={3}>
                <Text as="p" color="secondary">
                  A note is not a place to finish a thought. Sometimes it is simply a way to keep
                  the thread.
                </Text>
                <Text as="p" className={styles.highlight}>
                  The right context makes it easier to begin again.
                </Text>
              </VStack>

              <Divider />

              <HStack hAlign="between" vAlign="center">
                <Text type="supporting" color="secondary">
                  October 24
                </Text>
                <HStack gap={1} vAlign="center">
                  <Icon icon="check" color="accent" size="sm" />
                  <Text type="supporting" color="secondary">
                    Saved
                  </Text>
                </HStack>
              </HStack>
            </VStack>
          </Card>

          <Card className={styles.connectionCard} variant="muted">
            <HStack gap={2} vAlign="center">
              <Icon icon="copy" color="accent" size="sm" />
              <Text type="label">Everything stays connected</Text>
            </HStack>
          </Card>

          <Card className={styles.commentCard} elevation="med">
            <VStack gap={2}>
              <HStack hAlign="between" vAlign="center">
                <Text weight="semibold">Maya</Text>
                <Text type="supporting" color="secondary">
                  now
                </Text>
              </HStack>
              <Text as="p" type="supporting" color="secondary">
                “This belongs with your reading on slow work.”
              </Text>
              <HStack gap={1} vAlign="center">
                <Icon icon="checkDouble" color="accent" size="sm" />
                <Text type="supporting" color="accent">
                  Connected to Research
                </Text>
              </HStack>
            </VStack>
          </Card>
        </VStack>
      </Grid>

      <Divider />

      <VStack as="section" className={styles.features} gap={5}>
        <Grid columns={{ minWidth: 220, max: 3 }} gap={6}>
          <VStack gap={2}>
            <Icon icon="upload" color="accent" />
            <Heading level={2}>Collect without breaking flow</Heading>
            <Text as="p" color="secondary" textWrap="pretty">
              Save documents and readable web pages with their source context intact.
            </Text>
          </VStack>
          <VStack gap={2}>
            <Icon icon="copy" color="accent" />
            <Heading level={2}>Keep the conversation close</Heading>
            <Text as="p" color="secondary" textWrap="pretty">
              Comments and marks stay beside the passages that prompted them.
            </Text>
          </VStack>
          <VStack gap={2}>
            <Icon icon="search" color="accent" />
            <Heading level={2}>Find your way back</Heading>
            <Text as="p" color="secondary" textWrap="pretty">
              Build connections between notes so an old thought can become a new starting point.
            </Text>
          </VStack>
        </Grid>
      </VStack>

      <HStack as="footer" className={styles.footer} hAlign="between" wrap="wrap" gap={2}>
        <Text type="supporting" color="secondary">
          Less managing. More thinking.
        </Text>
        <Text type="supporting" color="secondary">
          one last note
        </Text>
      </HStack>
    </VStack>
  );
}
