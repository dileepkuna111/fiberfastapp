pipeline {
    agent any

   tools {
    tools {
    nodejs 'Nodealpine'
}

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '5'))
        skipDefaultCheckout(true)
    }

    environment {
        IMAGE_REPO = 'YOUR_DOCKERHUB_USERNAME/fiberconnect-usa'
        NAMESPACE = 'fiberconnect'
    }

    triggers {
        pollSCM('H/5 * * * *')
    }

    stages {
        stage('Clean Workspace') {
            steps {
                cleanWs()
            }
        }

        stage('Git Checkout') {
            steps {
                checkout scm
                sh 'git log -1 --oneline'
            }
        }

        stage('Install Dependencies') {
            steps {
                sh '''
                    node --version
                    npm --version
                    npm ci
                '''
            }
        }

        stage('Syntax and Unit Tests') {
            steps {
                sh '''
                    npm run check
                    npm test
                '''
            }
        }

        stage('Dependency Audit') {
            steps {
                sh 'npm audit --omit=dev --audit-level=high'
            }
        }

        stage('SonarQube Analysis') {
            steps {
                script {
                    def scanner = tool 'sonar-scanner'

                    withSonarQubeEnv('sonarqube') {
                        sh "${scanner}/bin/sonar-scanner"
                    }
                }
            }
        }

        stage('Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('Trivy Filesystem Scan') {
            steps {
                sh '''
                    trivy fs \
                      --scanners vuln,secret,misconfig \
                      --severity HIGH,CRITICAL \
                      --ignore-unfixed \
                      --exit-code 1 \
                      --format table \
                      --output trivy-fs.txt .
                '''
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    docker build \
                      --build-arg NODE_VERSION=$(node -p 'process.versions.node') \
                      -t "$IMAGE_REPO:$BUILD_NUMBER" .
                '''
            }
        }

        stage('Trivy Image Scan') {
            steps {
                sh '''
                    trivy image \
                      --severity HIGH,CRITICAL \
                      --ignore-unfixed \
                      --exit-code 1 \
                      --format table \
                      --output trivy-image.txt \
                      "$IMAGE_REPO:$BUILD_NUMBER"
                '''
            }
        }

        stage('Push Docker Image') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-creds',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_TOKEN'
                    )
                ]) {
                    sh '''
                        set +x
                        export DOCKER_CONFIG=$(mktemp -d)
                        trap 'rm -rf "$DOCKER_CONFIG"' EXIT

                        printf '%s' "$DOCKER_TOKEN" |
                        docker login \
                          -u "$DOCKER_USER" \
                          --password-stdin

                        docker push "$IMAGE_REPO:$BUILD_NUMBER"
                        docker logout
                    '''
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                withCredentials([
                    file(
                        credentialsId: 'kubeconfig',
                        variable: 'KUBECONFIG'
                    )
                ]) {
                    sh '''
                        sed "s|FIBERCONNECT_IMAGE|$IMAGE_REPO:$BUILD_NUMBER|g" \
                          k8s/deployment.yaml |
                          kubectl apply -f -

                        kubectl apply -f k8s/service.yaml

                        kubectl -n "$NAMESPACE" rollout status \
                          deployment/fiberconnect-app \
                          --timeout=300s
                    '''
                }
            }
        }

        stage('Deployment Verification') {
            steps {
                withCredentials([
                    file(
                        credentialsId: 'kubeconfig',
                        variable: 'KUBECONFIG'
                    )
                ]) {
                    sh '''
                        kubectl get deployments -n "$NAMESPACE"
                        kubectl get pods -n "$NAMESPACE" -o wide
                        kubectl get services -n "$NAMESPACE"
                    '''
                }
            }
        }
    }

    post {
        always {
            archiveArtifacts(
                artifacts: 'trivy-*.txt',
                allowEmptyArchive: true
            )
        }

        success {
            echo 'FiberConnect deployment successful'
        }

        failure {
            echo 'Pipeline failed. Investigate stage logs.'
        }

        cleanup {
            sh '''
                docker image rm \
                  "$IMAGE_REPO:$BUILD_NUMBER" || true
            '''
        }
    }
}
